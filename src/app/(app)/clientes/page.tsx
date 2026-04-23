import Link from "next/link";
import { Plus, Users2, Phone } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/page-header";

export const metadata = {
  title: "Clientes — ALCON Scale",
};

export const dynamic = "force-dynamic";

export default async function ClientesPage() {
  const supabase = await createClient();
  const { data: customers, error } = await supabase
    .from("customers")
    .select("id, name, phone, notes")
    .order("name", { ascending: true });

  return (
    <>
      <PageHeader
        title="Clientes"
        subtitle={`${customers?.length ?? 0} registrados`}
        right={
          <Link
            href="/clientes/nuevo"
            aria-label="Nuevo cliente"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-primary text-primary-foreground transition-transform active:scale-95"
          >
            <Plus className="h-5 w-5" />
          </Link>
        }
      />

      <section className="flex flex-1 flex-col gap-3 p-4">
        {error ? (
          <p className="rounded-xl border border-[var(--status-cancelado)]/40 bg-[var(--status-cancelado)]/10 p-4 text-sm text-[var(--status-cancelado)]">
            Error al cargar clientes: {error.message}
          </p>
        ) : null}

        {customers?.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border p-8 text-center text-muted-foreground">
            <Users2 className="h-8 w-8" />
            <p className="text-sm">Aún no hay clientes.</p>
            <Link
              href="/clientes/nuevo"
              className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-primary"
            >
              <Plus className="h-4 w-4" /> Registrar el primero
            </Link>
          </div>
        ) : (
          customers?.map((c) => (
            <Link
              key={c.id}
              href={`/clientes/${c.id}`}
              className="flex items-center gap-3 rounded-2xl border border-border bg-background p-4 transition-colors active:bg-muted"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary font-semibold">
                {c.name.charAt(0).toUpperCase()}
              </div>
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-medium">{c.name}</span>
                <span className="flex items-center gap-1 truncate text-xs text-muted-foreground">
                  {c.phone ? (
                    <>
                      <Phone className="h-3 w-3" />
                      {c.phone}
                    </>
                  ) : (
                    "Sin teléfono"
                  )}
                </span>
              </div>
            </Link>
          ))
        )}
      </section>
    </>
  );
}
