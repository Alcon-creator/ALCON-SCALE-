import Link from "next/link";
import { Plus, Package } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/page-header";
import { cn } from "@/lib/utils";

export const metadata = {
  title: "Catálogo — ALCON Scale",
};

export const dynamic = "force-dynamic";

function formatMinutes(value: string | number) {
  const n = typeof value === "string" ? parseFloat(value) : value;
  if (!Number.isFinite(n)) return String(value);
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

export default async function MaterialesPage() {
  const supabase = await createClient();
  const { data: materials, error } = await supabase
    .from("materials")
    .select("id, name, supplier, avg_minutes_per_hoja, unit, active")
    .order("active", { ascending: false })
    .order("name", { ascending: true });

  const active = materials?.filter((m) => m.active).length ?? 0;
  const total = materials?.length ?? 0;

  return (
    <>
      <PageHeader
        title="Materiales"
        subtitle={`${active} activos · ${total} total`}
        right={
          <Link
            href="/admin/materiales/nuevo"
            aria-label="Nuevo material"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-primary text-primary-foreground transition-transform active:scale-95"
          >
            <Plus className="h-5 w-5" />
          </Link>
        }
      />

      <section className="flex flex-1 flex-col gap-3 p-4">
        {error ? (
          <p className="rounded-xl border border-[var(--status-cancelado)]/40 bg-[var(--status-cancelado)]/10 p-4 text-sm text-[var(--status-cancelado)]">
            Error al cargar materiales: {error.message}
          </p>
        ) : null}

        {total === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border p-8 text-center text-muted-foreground">
            <Package className="h-8 w-8" />
            <p className="text-sm">No hay materiales registrados.</p>
            <Link
              href="/admin/materiales/nuevo"
              className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-primary"
            >
              <Plus className="h-4 w-4" /> Crear el primero
            </Link>
          </div>
        ) : (
          materials?.map((m) => (
            <Link
              key={m.id}
              href={`/admin/materiales/${m.id}`}
              className={cn(
                "flex items-center gap-3 rounded-2xl border border-border bg-background p-4 transition-colors active:bg-muted",
                !m.active && "opacity-60"
              )}
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-muted">
                <Package className="h-5 w-5" />
              </div>
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-center gap-2">
                  <span className="truncate font-medium">{m.name}</span>
                  {!m.active ? (
                    <span className="shrink-0 rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                      inactivo
                    </span>
                  ) : null}
                </div>
                <span className="truncate text-xs text-muted-foreground">
                  {m.supplier ?? "Sin proveedor"} ·{" "}
                  {formatMinutes(m.avg_minutes_per_hoja)} min/{m.unit}
                </span>
              </div>
            </Link>
          ))
        )}
      </section>
    </>
  );
}
