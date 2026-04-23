import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SessionProvider } from "@/components/session-provider";
import { TabBar } from "@/components/tab-bar";
import { FabMenu } from "@/components/fab-menu";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("user_id, full_name, role, active")
    .eq("user_id", user.id)
    .single();

  if (!profile || !profile.active) redirect("/login");

  const isAdmin = profile.role === "admin";

  return (
    <SessionProvider
      profile={{
        user_id: profile.user_id,
        full_name: profile.full_name,
        role: profile.role,
      }}
    >
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col pb-[calc(4rem+env(safe-area-inset-bottom))]">
        {children}
      </div>
      {/* isAdmin viene del server — sin hydration race */}
      <TabBar isAdmin={isAdmin} />
      {/* FAB flotante independiente del TabBar (stacking aislado) */}
      <FabMenu />
    </SessionProvider>
  );
}
