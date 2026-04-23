import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/page-header";
import { NewOrderForm } from "../../nuevo/new-order-form";

export const metadata = {
  title: "Editar pedido — ALCON Scale",
};

export const dynamic = "force-dynamic";

export default async function EditOrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: order }, { data: items }, { data: profile }, { data: materials }, { data: customers }] = await Promise.all([
    supabase
      .from("orders")
      .select("id, code, customer_id, status, delivery_date, notes, responsible_user_id")
      .eq("id", id)
      .single(),
    supabase
      .from("order_items")
      .select("material_id, hoja_count, dimensions")
      .eq("order_id", id),
    supabase.from("profiles").select("role").eq("user_id", user.id).single(),
    supabase
      .from("materials")
      .select("id, name, supplier, avg_minutes_per_hoja")
      .eq("active", true)
      .order("name"),
    supabase.from("customers").select("id, name, phone").order("name"),
  ]);

  if (!order) notFound();

  const isAdmin = profile?.role === "admin";
  const isOwner = order.responsible_user_id === user.id;
  if (!isAdmin && !isOwner) {
    redirect(`/pedidos/${id}`);
  }

  if (order.status === "entregado" || order.status === "cancelado") {
    redirect(`/pedidos/${id}`);
  }

  return (
    <>
      <PageHeader title={`Editar ${order.code}`} subtitle="Modificar pedido" />
      <section className="flex flex-1 flex-col p-4">
        <NewOrderForm
          mode="edit"
          materials={materials ?? []}
          customers={customers ?? []}
          initial={{
            id: order.id,
            customer_id: order.customer_id,
            delivery_date: order.delivery_date,
            notes: order.notes,
            items:
              items?.map((it) => ({
                material_id: it.material_id,
                hoja_count: it.hoja_count,
                dimensions:
                  (it.dimensions as {
                    ancho?: number;
                    largo?: number;
                    espesor?: number;
                  } | null) ?? null,
              })) ?? [],
          }}
        />
      </section>
    </>
  );
}
