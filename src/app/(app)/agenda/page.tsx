import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/page-header";
import {
  isValidDateString,
  laPazDayRange,
  todayLaPazDateString,
} from "@/lib/orders/agenda";
import type { OrderStatus } from "@/lib/orders/status";
import { AgendaView } from "./agenda-view";

export const metadata = {
  title: "Agenda — ALCON Scale",
};

export const dynamic = "force-dynamic";

type ScheduleRow = {
  id: string;
  order_id: string;
  start_datetime: string;
  end_datetime: string;
  order: {
    code: string;
    status: OrderStatus;
    customer: { name: string } | null;
  } | null;
};

export default async function AgendaPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const { date: dateParam } = await searchParams;
  const date =
    dateParam && isValidDateString(dateParam)
      ? dateParam
      : todayLaPazDateString();

  const { startUtc, endUtc } = laPazDayRange(date);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("schedule_assignments")
    .select(
      "id, order_id, start_datetime, end_datetime, order:orders(code, status, customer:customers(name))"
    )
    .gte("start_datetime", startUtc.toISOString())
    .lt("start_datetime", endUtc.toISOString())
    .order("start_datetime", { ascending: true });

  const rows = (data ?? []) as unknown as ScheduleRow[];
  const blocks = rows
    .filter((r) => r.order) // defensive
    .map((r) => ({
      id: r.id,
      order_id: r.order_id,
      code: r.order!.code,
      customer_name: r.order!.customer?.name ?? "Sin cliente",
      status: r.order!.status,
      start_datetime: r.start_datetime,
      end_datetime: r.end_datetime,
    }));

  return (
    <>
      <PageHeader
        title="Agenda"
        subtitle={`${blocks.length} ${blocks.length === 1 ? "pedido" : "pedidos"} · máquina principal`}
      />
      {error ? (
        <div className="mx-4 mt-4 rounded-xl border border-[var(--status-cancelado)]/40 bg-[var(--status-cancelado)]/10 p-4 text-sm text-[var(--status-cancelado)]">
          Error al cargar agenda: {error.message}
        </div>
      ) : null}
      <AgendaView date={date} blocks={blocks} />
    </>
  );
}
