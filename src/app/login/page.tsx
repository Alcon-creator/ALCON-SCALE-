import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { LoginForm } from "./login-form";

export const metadata = {
  title: "Entrar — ALCON Scale",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect(next && next.startsWith("/") ? next : "/agenda");

  return (
    <main className="flex min-h-full flex-1 items-center justify-center px-6 py-10">
      <div className="w-full max-w-sm">
        <header className="mb-8 flex flex-col items-center gap-2">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground text-2xl font-bold">
            A
          </div>
          <h1 className="text-2xl font-semibold">ALCON Scale</h1>
          <p className="text-sm text-muted-foreground">
            Agenda y programación de corte
          </p>
        </header>

        <LoginForm next={next} />
      </div>
    </main>
  );
}
