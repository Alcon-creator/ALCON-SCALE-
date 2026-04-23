import Link from "next/link";
import { Users, Package, LogOut, Users2 } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { LogoutButton } from "@/components/logout-button";

export const metadata = {
  title: "Admin — ALCON Scale",
};

const sections = [
  {
    href: "/materiales",
    label: "Catálogo de materiales",
    description: "Altas, ediciones y tiempos por HOJA",
    Icon: Package,
  },
  {
    href: "/clientes",
    label: "Clientes",
    description: "Lista, alta y edición de clientes",
    Icon: Users2,
  },
  {
    href: "/admin/usuarios",
    label: "Usuarios del sistema",
    description: "Crear y desactivar vendedores",
    Icon: Users,
  },
];

export default function AdminPage() {
  return (
    <>
      <PageHeader title="Admin" subtitle="Configuración del sistema" />
      <section className="flex flex-1 flex-col gap-3 p-4">
        {sections.map(({ href, label, description, Icon }) => (
          <Link
            key={href}
            href={href}
            className="flex items-center gap-4 rounded-2xl border border-border bg-background p-4 transition-colors active:bg-muted"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-muted">
              <Icon className="h-5 w-5" />
            </div>
            <div className="flex flex-1 flex-col">
              <span className="font-medium">{label}</span>
              <span className="text-xs text-muted-foreground">
                {description}
              </span>
            </div>
          </Link>
        ))}

        <div className="mt-4 flex items-center justify-between rounded-2xl border border-border p-4">
          <div className="flex items-center gap-3">
            <LogOut className="h-5 w-5 text-muted-foreground" />
            <span className="text-sm">Cerrar sesión</span>
          </div>
          <LogoutButton />
        </div>
      </section>
    </>
  );
}
