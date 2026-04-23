"use client";

import { useSessionStore } from "@/lib/store/session";

/**
 * Acceso sincrónico al perfil del usuario autenticado.
 * El store se hidrata desde el layout (app) server-side via SessionProvider.
 */
export function useProfile() {
  return useSessionStore((s) => s.profile);
}

export function useIsAdmin() {
  return useSessionStore((s) => s.profile?.role === "admin");
}
