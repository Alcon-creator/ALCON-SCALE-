import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/page-header";
import {
  BUSINESS_END_HOUR,
  BUSINESS_START_HOUR,
  addDays,
  laPazToUtcISO,
  todayLaPazDateString,
} from "@/lib/orders/agenda";
import { SlotPicker } from "./slot-picker";

export const metadata = {
  title: "Programar pedido — ALCON Scale",
};

export const dynamic = "force-dynamic";

const DAYS_AHEAD = 7; // hoy + 6 siguientes

function generateCandidatesForDay(
  date: string,
  durationMin: number,
  existing: Array<{ start_epoch: number; end_epoch: number }>,
  excludeAssignmentBlocks: boolean = false
): Array<{ hour: number; minute: number; startIso: string; endIso: string }> {
  void excludeAssignmentBlocks; // reservado por si luego filtramos per-assignment
  const STEP = 15;
  const out: Array<{
    hour: number;
    minute: number;
    startIso: string;
    endIso: string;
  }> = [];
  for (let h = BUSINESS_START_HOUR; h < BUSINESS_END_HOUR; h++) {
    for (let m = 0; m < 60; m += STEP) {
      const startTotal = h * 60 + m;
      const endTotal = startTotal + durationMin;
      if (endTotal > BUSINESS_END_HOUR * 60) continue;

      const endH = Math.floor(endTotal / 60);
      const endM = endTotal % 60;
      const startIso = laPazToUtcISO(date, h, m);
      const endIso = laPazToUtcISO(date, endH, endM);
      const sEp = new Date(startIso).getTime();
      const eEp = new Date(endIso).getTime();

      const conflict = existing.some(
        (b) => sEp < b.end_epoch && eEp > b.start_epoch
      );
      if (!conflict) out.push({ hour: h, minute: m, startIso, endIso });
    }
  }
  return out;
}

export default async function ProgramarPedidoPage({
  params,
  searchParams,
}: {
  params: Promise<{ orderId: string }>;
  searchParams: Promise<{ mode?: string }>;
}) {
  const { orderId } = await params;
  const { mode: modeParam } = await searchParams;

  const supabase = await createClient();

  const [{ data: order }, { data: existingAssignment }] = await Promise.all([
    supabase
      .from("orders")
      .select(
        "id, code, status, estimated_duration_minutes, customer:customers(name)"
      )
      .eq("id", orderId)
      .single(),
    supabase
      .from("schedule_assignments")
      .select("id, start_datetime, end_datetime")
      .eq("order_id", orderId)
      .maybeSingle(),
  ]);

  if (!order) notFound();

  const mode: "create" | "reschedule" =
    modeParam === "reschedule" || existingAssignment ? "reschedule" : "create";

  const duration = order.estimated_duration_minutes;
  if (!duration || duration <= 0) {
    return (
      <>
        <PageHeader title="Programar" subtitle={order.code} />
        <section className="flex flex-1 flex-col gap-4 p-4">
          <div className="rounded-2xl border border-[var(--status-cancelado)]/40 bg-[var(--status-cancelado)]/10 p-4 text-sm text-[var(--status-cancelado)]">
            Este pedido no tiene duración estimada. Editá el pedido para
            agregar items antes de programarlo.
          </div>
        </section>
      </>
    );
  }

  // Rango UTC de 7 días para fetch de existentes
  const startDate = todayLaPazDateString();
  const endDate = addDays(startDate, DAYS_AHEAD);
  const rangeStart = laPazToUtcISO(startDate, 0, 0);
  const rangeEnd = laPazToUtcISO(endDate, 0, 0);

  const { data: assignments } = await supabase
    .from("schedule_assignments")
    .select(
      "id, start_datetime, end_datetime, order:orders(code, customer:customers(name))"
    )
    .gte("start_datetime", rangeStart)
    .lt("start_datetime", rangeEnd);

  // Construir days[] con candidatos
  const days = [];
  for (let i = 0; i < DAYS_AHEAD; i++) {
    const date = addDays(startDate, i);
    const { startUtc, endUtc } = {
      startUtc: new Date(laPazToUtcISO(date, 0, 0)),
      endUtc: new Date(laPazToUtcISO(addDays(date, 1), 0, 0)),
    };

    const dayAssignments = (assignments ?? []).filter((a) => {
      const t = new Date(a.start_datetime).getTime();
      return t >= startUtc.getTime() && t < endUtc.getTime();
    });

    const existing = dayAssignments.map((a) => ({
      id: a.id,
      start_epoch: new Date(a.start_datetime).getTime(),
      end_epoch: new Date(a.end_datetime).getTime(),
      customer_name: a.order?.customer?.name ?? "Sin cliente",
      code: a.order?.code ?? "—",
    }));

    // Para reprogramar, excluir el assignment propio del conflicto
    const existingForOverlap = existingAssignment
      ? existing.filter((e) => e.id !== existingAssignment.id)
      : existing;

    const candidates = generateCandidatesForDay(
      date,
      duration,
      existingForOverlap
    );

    days.push({
      date,
      existing: existing.filter((e) => e.id !== existingAssignment?.id),
      candidates,
    });
  }

  return (
    <>
      <PageHeader
        title={mode === "reschedule" ? "Mover pedido" : "Programar pedido"}
        subtitle={order.code}
      />
      <SlotPicker
        orderId={order.id}
        mode={mode}
        durationMinutes={duration}
        customerName={order.customer?.name ?? "Sin cliente"}
        code={order.code}
        days={days}
        currentStartIso={existingAssignment?.start_datetime ?? null}
        currentEndIso={existingAssignment?.end_datetime ?? null}
      />
    </>
  );
}
