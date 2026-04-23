import Link from "next/link";
import { notFound } from "next/navigation";
import { Calendar, Clock, FileText, Pencil, Phone, User } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { formatDuration } from "@/lib/orders/status";
import { StatusActions } from "./status-actions";
import { CancelDialog } from "./cancel-dialog";

export const metadata = {
  title: "Pedido — ALCON Scale",
};

export const dynamic = "force-dynamic";

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: order }, { data: items }, { data: profile }] =
    await Promise.all([
      supabase
        .from("orders")
        .select(
          "id, code, status, delivery_date, notes, estimated_duration_minutes, cancellation_reason, responsible_user_id, created_at, customer:customers(id, name, phone), responsible:profiles!orders_responsible_user_id_fkey(full_name)"
        )
        .eq("id", id)
        .single(),
      supabase
        .from("order_items")
        .select("id, hoja_count, dimensions, material:materials(name, supplier, avg_minutes_per_hoja, unit)")
        .eq("order_id", id),
      user
        ? supabase.from("profiles").select("role").eq("user_id", user.id).single()
        : Promise.resolve({ data: null }),
    ]);

  if (!order) notFound();

  const isAdmin = profile?.role === "admin";
  const isOwner = order.responsible_user_id === user?.id;
  const canEdit = isAdmin || isOwner;

  const isFinalized =
    order.status === "entregado" || order.status === "cancelado";

  return (
    <>
      <PageHeader
        title={order.code}
        subtitle={order.customer?.name ?? "Sin cliente"}
        right={<StatusBadge status={order.status} />}
      />

      <section className="flex flex-1 flex-col gap-4 p-4 pb-12">
        {/* Cliente */}
        <div className="flex flex-col gap-2 rounded-2xl border border-border p-4">
          <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <User className="h-4 w-4" /> Cliente
          </div>
          <div>
            <p className="font-semibold">{order.customer?.name ?? "—"}</p>
            {order.customer?.phone ? (
              <p className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground">
                <Phone className="h-3 w-3" />
                {order.customer.phone}
              </p>
            ) : null}
          </div>
        </div>

        {/* Resumen */}
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-2xl border border-border p-3">
            <p className="flex items-center gap-1 text-xs text-muted-foreground">
              <Clock className="h-3 w-3" /> Duración
            </p>
            <p className="mt-1 font-medium">
              {order.estimated_duration_minutes
                ? formatDuration(order.estimated_duration_minutes)
                : "—"}
            </p>
          </div>
          <div className="rounded-2xl border border-border p-3">
            <p className="flex items-center gap-1 text-xs text-muted-foreground">
              <Calendar className="h-3 w-3" /> Entrega
            </p>
            <p className="mt-1 font-medium">{order.delivery_date ?? "—"}</p>
          </div>
        </div>

        {/* Items */}
        <div className="flex flex-col gap-2 rounded-2xl border border-border p-4">
          <h3 className="text-sm font-medium text-muted-foreground">
            Items ({items?.length ?? 0})
          </h3>
          {items?.length === 0 ? (
            <p className="text-sm text-muted-foreground">Sin items.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-border">
              {items?.map((it) => {
                const dims = it.dimensions as
                  | {
                      ancho?: number;
                      largo?: number;
                      espesor?: number;
                    }
                  | null;
                const dimText = dims
                  ? [dims.ancho, dims.largo, dims.espesor]
                      .filter((v): v is number => typeof v === "number")
                      .join(" × ")
                  : "";
                return (
                  <li key={it.id} className="flex flex-col py-3 first:pt-0 last:pb-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-medium truncate">
                        {it.material?.name ?? "Material desconocido"}
                      </span>
                      <span className="shrink-0 text-sm font-semibold">
                        {it.hoja_count} {it.material?.unit ?? "HOJA"}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                      {it.material?.supplier ? (
                        <span>{it.material.supplier}</span>
                      ) : null}
                      {dimText ? <span>Dim: {dimText}</span> : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Notas */}
        {order.notes ? (
          <div className="flex flex-col gap-2 rounded-2xl border border-border p-4">
            <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <FileText className="h-4 w-4" /> Notas
            </div>
            <p className="whitespace-pre-wrap text-sm">{order.notes}</p>
          </div>
        ) : null}

        {/* Cancelación */}
        {order.status === "cancelado" && order.cancellation_reason ? (
          <div className="flex flex-col gap-1 rounded-2xl border border-[var(--status-cancelado)]/30 bg-[var(--status-cancelado)]/5 p-4">
            <p className="text-xs font-medium text-[var(--status-cancelado)]">
              Motivo de cancelación
            </p>
            <p className="text-sm">{order.cancellation_reason}</p>
          </div>
        ) : null}

        {/* Responsable */}
        <p className="text-xs text-muted-foreground">
          Responsable: {order.responsible?.full_name ?? "—"}
        </p>

        {/* Acciones */}
        {!isFinalized ? (
          <div className="flex flex-col gap-2 pt-2">
            <StatusActions orderId={order.id} status={order.status} />

            {canEdit ? (
              <Link
                href={`/pedidos/${order.id}/editar`}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-border bg-muted px-4 text-base font-medium text-foreground transition-colors hover:bg-muted/80 active:bg-muted/60"
              >
                <Pencil className="h-4 w-4" />
                Editar pedido
              </Link>
            ) : null}

            <CancelDialog orderId={order.id} />
          </div>
        ) : null}
      </section>
    </>
  );
}
