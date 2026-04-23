import Link from "next/link";
import { ClipboardList, Calendar, Clock } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import {
  formatDuration,
  ALL_STATUSES,
  type OrderStatus,
} from "@/lib/orders/status";
import { OrdersFilters } from "./orders-filters";

export const metadata = {
  title: "Pedidos — ALCON Scale",
};

export const dynamic = "force-dynamic";

function parseStatus(v: string | undefined): OrderStatus | null {
  if (!v) return null;
  return (ALL_STATUSES as readonly string[]).includes(v)
    ? (v as OrderStatus)
    : null;
}

export default async function PedidosPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const { status: statusParam, q: queryParam } = await searchParams;
  const status = parseStatus(statusParam);
  const query = queryParam?.trim() ?? "";

  const supabase = await createClient();
  let queryBuilder = supabase
    .from("orders")
    .select(
      "id, code, status, delivery_date, estimated_duration_minutes, created_at, customer:customers(name)"
    )
    .order("created_at", { ascending: false });

  if (status) queryBuilder = queryBuilder.eq("status", status);
  if (query.length > 0) {
    queryBuilder = queryBuilder.ilike("customers.name", `%${query}%`);
  }

  const { data: orders, error } = await queryBuilder;

  const filtered = query.length > 0
    ? (orders ?? []).filter((o) =>
        o.customer?.name?.toLowerCase().includes(query.toLowerCase())
      )
    : (orders ?? []);

  return (
    <>
      <PageHeader
        title="Pedidos"
        subtitle={`${filtered.length} ${filtered.length === 1 ? "pedido" : "pedidos"}`}
      />

      <section className="flex flex-1 flex-col gap-4 p-4">
        <OrdersFilters />

        {error ? (
          <p className="rounded-xl border border-[var(--status-cancelado)]/40 bg-[var(--status-cancelado)]/10 p-4 text-sm text-[var(--status-cancelado)]">
            Error al cargar pedidos: {error.message}
          </p>
        ) : null}

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border p-8 text-center text-muted-foreground">
            <ClipboardList className="h-8 w-8" />
            <p className="text-sm">
              {status || query
                ? "No hay pedidos con esos filtros."
                : "Aún no hay pedidos."}
            </p>
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {filtered.map((o) => (
              <li key={o.id}>
                <Link
                  href={`/pedidos/${o.id}`}
                  className="flex flex-col gap-2 rounded-2xl border border-border bg-background p-4 transition-colors active:bg-muted"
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
                    <StatusBadge status={o.status} />
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    {o.estimated_duration_minutes ? (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatDuration(o.estimated_duration_minutes)}
                      </span>
                    ) : null}
                    {o.delivery_date ? (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {o.delivery_date}
                      </span>
                    ) : null}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
