import Link from "next/link";
import { AlertCircle, Calendar, Clock, ClipboardList } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/page-header";
import { formatDuration } from "@/lib/orders/status";
import { todayLaPazDateString } from "@/lib/orders/agenda";
import { cn } from "@/lib/utils";

export const metadata = {
  title: "Pendientes — ALCON Scale",
};

export const dynamic = "force-dynamic";

type Urgency = "vencido" | "hoy" | "proximo" | "normal" | "sin_fecha";

function classifyUrgency(
  deliveryDate: string | null,
  today: string
): Urgency {
  if (!deliveryDate) return "sin_fecha";
  if (deliveryDate < today) return "vencido";
  if (deliveryDate === today) return "hoy";
  // Próximo: <= today + 2 días
  const [y, m, d] = today.split("-").map(Number);
  const plus2 = new Date(Date.UTC(y, m - 1, d + 2));
  const plus2Str = `${plus2.getUTCFullYear()}-${String(plus2.getUTCMonth() + 1).padStart(2, "0")}-${String(plus2.getUTCDate()).padStart(2, "0")}`;
  if (deliveryDate <= plus2Str) return "proximo";
  return "normal";
}

const URGENCY_BADGE: Record<Urgency, { label: string; className: string } | null> =
  {
    vencido: {
      label: "Vencido",
      className:
        "bg-[var(--status-cancelado)]/15 text-[var(--status-cancelado)] border-[var(--status-cancelado)]/40",
    },
    hoy: {
      label: "Hoy",
      className:
        "bg-[var(--status-en-corte)]/15 text-[var(--status-en-corte)] border-[var(--status-en-corte)]/40",
    },
    proximo: {
      label: "Próximo",
      className:
        "bg-[var(--status-confirmado)]/15 text-[var(--status-confirmado)] border-[var(--status-confirmado)]/40",
    },
    normal: null,
    sin_fecha: null,
  };

export default async function PendientesPage() {
  const supabase = await createClient();

  const { data: orders, error } = await supabase
    .from("orders")
    .select(
      "id, code, delivery_date, estimated_duration_minutes, created_at, customer:customers(name), assignment:schedule_assignments(id)"
    )
    .eq("status", "confirmado")
    .order("delivery_date", { ascending: true, nullsFirst: false });

  // Filtra los que ya tienen schedule_assignment
  const pending = (orders ?? []).filter((o) => {
    const assignment = o.assignment as
      | { id: string }
      | { id: string }[]
      | null
      | undefined;
    if (!assignment) return true;
    if (Array.isArray(assignment)) return assignment.length === 0;
    return false; // objeto presente → ya tiene asignación
  });

  const today = todayLaPazDateString();

  return (
    <>
      <PageHeader title="Pendientes" subtitle="Pedidos por programar" />

      <section className="flex flex-1 flex-col gap-4 p-4">
        {/* Contador prominente */}
        <div className="flex items-center gap-4 rounded-2xl border border-primary/30 bg-primary/5 p-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <span className="text-xl font-bold">{pending.length}</span>
          </div>
          <div className="flex flex-col">
            <p className="text-sm font-semibold text-foreground">
              {pending.length === 1
                ? "pedido pendiente por programar"
                : "pedidos pendientes por programar"}
            </p>
            <p className="text-xs text-muted-foreground">
              Tap para asignar un slot en la agenda
            </p>
          </div>
        </div>

        {error ? (
          <p className="rounded-xl border border-[var(--status-cancelado)]/40 bg-[var(--status-cancelado)]/10 p-4 text-sm text-[var(--status-cancelado)]">
            Error al cargar pendientes: {error.message}
          </p>
        ) : null}

        {pending.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border p-8 text-center text-muted-foreground">
            <ClipboardList className="h-8 w-8" />
            <p className="text-sm">
              Sin pedidos confirmados esperando programación.
            </p>
            <p className="text-xs">
              Cuando un pedido pase de "Recibido" a "Confirmado" aparecerá
              aquí.
            </p>
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {pending.map((o) => {
              const urgency = classifyUrgency(o.delivery_date, today);
              const badge = URGENCY_BADGE[urgency];
              return (
                <li key={o.id}>
                  <Link
                    href={`/pendientes/${o.id}/programar`}
                    className={cn(
                      "flex flex-col gap-2 rounded-2xl border bg-background p-4 transition-colors active:bg-muted",
                      urgency === "vencido"
                        ? "border-[var(--status-cancelado)]/40"
                        : "border-border"
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate font-medium">
                          {o.customer?.name ?? "Sin cliente"}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {o.code}
                        </span>
                      </div>
                      {badge ? (
                        <span
                          className={cn(
                            "inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium",
                            badge.className
                          )}
                        >
                          {urgency === "vencido" ? (
                            <AlertCircle className="h-3 w-3" />
                          ) : null}
                          {badge.label}
                        </span>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                      {o.estimated_duration_minutes ? (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatDuration(o.estimated_duration_minutes)}
                        </span>
                      ) : null}
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {o.delivery_date ?? "Sin fecha"}
                      </span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
