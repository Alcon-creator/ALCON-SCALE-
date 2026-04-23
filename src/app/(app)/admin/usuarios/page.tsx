import Link from "next/link";
import { Plus, Shield, User, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/page-header";
import { cn } from "@/lib/utils";
import { ToggleUserActiveButton } from "./toggle-active-button";

export const metadata = {
  title: "Usuarios — ALCON Scale",
};

export const dynamic = "force-dynamic";

export default async function UsuariosPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profiles, error } = await supabase
    .from("profiles")
    .select("user_id, full_name, role, active, created_at")
    .order("active", { ascending: false })
    .order("full_name", { ascending: true });

  const activeCount = profiles?.filter((p) => p.active).length ?? 0;
  const total = profiles?.length ?? 0;

  return (
    <>
      <PageHeader
        title="Usuarios del sistema"
        subtitle={`${activeCount} activos · ${total} total`}
        right={
          <Link
            href="/admin/usuarios/nuevo"
            aria-label="Nuevo usuario"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-primary text-primary-foreground transition-transform active:scale-95"
          >
            <Plus className="h-5 w-5" />
          </Link>
        }
      />

      <section className="flex flex-1 flex-col gap-3 p-4">
        {error ? (
          <p className="rounded-xl border border-[var(--status-cancelado)]/40 bg-[var(--status-cancelado)]/10 p-4 text-sm text-[var(--status-cancelado)]">
            Error al cargar usuarios: {error.message}
          </p>
        ) : null}

        {total === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border p-8 text-center text-muted-foreground">
            <Users className="h-8 w-8" />
            <p className="text-sm">No hay usuarios registrados.</p>
          </div>
        ) : (
          profiles?.map((p) => {
            const isSelf = p.user_id === user?.id;
            const isAdmin = p.role === "admin";
            return (
              <article
                key={p.user_id}
                className={cn(
                  "flex flex-col gap-3 rounded-2xl border border-border bg-background p-4",
                  !p.active && "opacity-60"
                )}
              >
                {/* Fila: avatar + nombre/rol */}
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className={cn(
                      "flex h-11 w-11 shrink-0 items-center justify-center rounded-full",
                      isAdmin
                        ? "bg-primary/15 text-primary"
                        : "bg-muted text-muted-foreground"
                    )}
                  >
                    {isAdmin ? (
                      <Shield className="h-5 w-5" />
                    ) : (
                      <User className="h-5 w-5" />
                    )}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate font-medium">
                        {p.full_name}
                      </span>
                      {isSelf ? (
                        <span className="shrink-0 rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium uppercase text-primary">
                          Tú
                        </span>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span className="capitalize">{p.role}</span>
                      {!p.active ? (
                        <span className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide">
                          inactivo
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>

                {/* Acción: apilada abajo, full-width */}
                {!isSelf ? (
                  <ToggleUserActiveButton
                    userId={p.user_id}
                    active={p.active}
                  />
                ) : null}
              </article>
            );
          })
        )}
      </section>
    </>
  );
}
