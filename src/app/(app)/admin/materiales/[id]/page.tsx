import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/page-header";
import { MaterialForm } from "../material-form";
import { ToggleActiveButton } from "./toggle-active-button";

export const metadata = {
  title: "Editar material — ALCON Scale",
};

export const dynamic = "force-dynamic";

export default async function EditMaterialPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: material } = await supabase
    .from("materials")
    .select("id, name, supplier, avg_minutes_per_hoja, active")
    .eq("id", id)
    .single();

  if (!material) notFound();

  return (
    <>
      <PageHeader
        title="Editar material"
        subtitle={material.name}
      />
      <section className="flex flex-1 flex-col gap-6 p-4">
        <MaterialForm
          initial={{
            id: material.id,
            name: material.name,
            supplier: material.supplier,
            avg_minutes_per_hoja: material.avg_minutes_per_hoja,
          }}
        />

        <div className="flex flex-col gap-2 rounded-2xl border border-border p-4">
          <p className="text-sm font-medium">
            Estado: {material.active ? "Activo" : "Inactivo"}
          </p>
          <p className="text-xs text-muted-foreground">
            Los materiales inactivos no aparecen al crear nuevos pedidos pero
            se conservan para historial.
          </p>
          <ToggleActiveButton id={material.id} active={material.active} />
        </div>
      </section>
    </>
  );
}
