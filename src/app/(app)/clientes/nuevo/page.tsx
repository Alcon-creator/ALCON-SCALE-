import { PageHeader } from "@/components/page-header";
import { CustomerForm } from "../customer-form";

export const metadata = {
  title: "Nuevo cliente — ALCON Scale",
};

export default function NuevoClientePage() {
  return (
    <>
      <PageHeader title="Nuevo cliente" />
      <section className="flex flex-1 flex-col p-4">
        <CustomerForm />
      </section>
    </>
  );
}
