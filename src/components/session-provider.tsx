"use client";

import { useEffect, useState } from "react";
import { useSessionStore, type Profile } from "@/lib/store/session";

export function SessionProvider({
  profile,
  children,
}: {
  profile: Profile | null;
  children: React.ReactNode;
}) {
  const setProfile = useSessionStore((s) => s.setProfile);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    // Hidratación asíncrona para evitar race conditions
    setProfile(profile);
    setHydrated(true);
  }, [profile, setProfile]);

  return (
    <>
      {/* Renderiza children aunque no esté hidratado aún */}
      {children}
    </>
  );
}
