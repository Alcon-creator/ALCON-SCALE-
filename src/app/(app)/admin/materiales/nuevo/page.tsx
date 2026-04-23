import { PageHeader } from "@/components/page-header";
import { MaterialForm } from "../material-form";

export const metadata = {
  title: "Nuevo material — ALCON Scale",
};

export default function NuevoMaterialPage() {
  return (
    <>
      <PageHeader title="Nuevo material" subtitle="Catálogo" />
      <section className="flex flex-1 flex-col p-4">
        <MaterialForm />
      </section>
    </>
  );
}
