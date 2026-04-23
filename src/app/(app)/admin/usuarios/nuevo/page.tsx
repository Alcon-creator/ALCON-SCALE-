import { PageHeader } from "@/components/page-header";
import { UserForm } from "./user-form";

export const metadata = {
  title: "Nuevo usuario — ALCON Scale",
};

export default function NuevoUsuarioPage() {
  return (
    <>
      <PageHeader title="Nuevo usuario" subtitle="Alta de vendedor o admin" />
      <section className="flex flex-1 flex-col p-4">
        <UserForm />
      </section>
    </>
  );
}
