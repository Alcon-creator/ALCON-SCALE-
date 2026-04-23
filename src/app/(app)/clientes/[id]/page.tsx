import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/page-header";
import { CustomerForm } from "../customer-form";

export const metadata = {
  title: "Editar cliente — ALCON Scale",
};

export const dynamic = "force-dynamic";

export default async function EditClientePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: customer } = await supabase
    .from("customers")
    .select("id, name, phone, notes")
    .eq("id", id)
    .single();

  if (!customer) notFound();

  return (
    <>
      <PageHeader title="Editar cliente" subtitle={customer.name} />
      <section className="flex flex-1 flex-col p-4">
        <CustomerForm
          initial={{
            id: customer.id,
            name: customer.name,
            phone: customer.phone,
            notes: customer.notes,
          }}
        />
      </section>
    </>
  );
}
