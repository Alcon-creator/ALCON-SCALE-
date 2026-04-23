"use client";

import { useTransition } from "react";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { signOutAction } from "@/app/login/actions";

interface LogoutButtonProps {
  fullWidth?: boolean;
}

export function LogoutButton({ fullWidth = false }: LogoutButtonProps) {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      variant="destructive"
      size="md"
      className={fullWidth ? "w-full" : undefined}
      onClick={() => startTransition(() => signOutAction())}
      disabled={pending}
      aria-label="Cerrar sesión"
    >
      <LogOut className="h-4 w-4" />
      {pending ? "Saliendo…" : "Cerrar sesión"}
    </Button>
  );
}
