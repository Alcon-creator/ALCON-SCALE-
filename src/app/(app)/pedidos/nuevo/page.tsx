import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/page-header";
import { NewOrderForm } from "./new-order-form";

export const metadata = {
  title: "Nuevo pedido — ALCON Scale",
};

export const dynamic = "force-dynamic";

export default async function NuevoPedidoPage() {
  const supabase = await createClient();

  const [{ data: materials }, { data: customers }] = await Promise.all([
    supabase
      .from("materials")
      .select("id, name, supplier, avg_minutes_per_hoja")
      .eq("active", true)
      .order("name"),
    supabase
      .from("customers")
      .select("id, name, phone")
      .order("name"),
  ]);

  return (
    <>
      <PageHeader title="Nuevo pedido" subtitle="Crear orden de corte" />
      <section className="flex flex-1 flex-col p-4">
        {!materials || materials.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            No hay materiales activos. Pedile al admin que agregue materiales
            en el catálogo antes de crear pedidos.
          </div>
        ) : (
          <NewOrderForm
            materials={materials}
            customers={customers ?? []}
          />
        )}
      </section>
    </>
  );
}
