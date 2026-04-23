import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/page-header";
import { LogoutButton } from "@/components/logout-button";
import { Package, UserCircle, Users2 } from "lucide-react";

export const metadata = {
  title: "Perfil — ALCON Scale",
};

export default async function PerfilPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = user
    ? await supabase
        .from("profiles")
        .select("full_name, role")
        .eq("user_id", user.id)
        .single()
    : { data: null };

  return (
    <>
      <PageHeader title="Mi perfil" />
      <section className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-center gap-4 rounded-2xl border border-border bg-muted/40 p-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <UserCircle className="h-7 w-7" />
          </div>
          <div className="flex flex-col">
            <span className="font-semibold">
              {profile?.full_name ?? user?.email}
            </span>
            <span className="text-xs capitalize text-muted-foreground">
              {profile?.role ?? "—"}
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-border px-4 py-3">
          <p className="text-xs text-muted-foreground">Correo</p>
          <p className="text-sm">{user?.email}</p>
        </div>

        <Link
          href="/materiales"
          className="flex items-center gap-4 rounded-2xl border border-border bg-background p-4 transition-colors active:bg-muted"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-muted">
            <Package className="h-5 w-5" />
          </div>
          <div className="flex flex-col">
            <span className="font-medium">Catálogo de materiales</span>
            <span className="text-xs text-muted-foreground">
              Ver y agregar materiales de corte
            </span>
          </div>
        </Link>

        <Link
          href="/clientes"
          className="flex items-center gap-4 rounded-2xl border border-border bg-background p-4 transition-colors active:bg-muted"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-muted">
            <Users2 className="h-5 w-5" />
          </div>
          <div className="flex flex-col">
            <span className="font-medium">Clientes</span>
            <span className="text-xs text-muted-foreground">
              Ver y registrar clientes
            </span>
          </div>
        </Link>

        <div className="mt-2">
          <LogoutButton fullWidth />
        </div>
      </section>
    </>
  );
}
