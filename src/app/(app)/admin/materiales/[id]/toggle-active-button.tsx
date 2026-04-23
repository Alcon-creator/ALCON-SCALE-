"use client";

import { useTransition } from "react";
import { Power, PowerOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { setMaterialActiveAction } from "../actions";

export function ToggleActiveButton({
  id,
  active,
}: {
  id: string;
  active: boolean;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      variant={active ? "secondary" : "primary"}
      size="md"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await setMaterialActiveAction(id, !active);
        })
      }
    >
      {active ? (
        <PowerOff className="h-4 w-4" />
      ) : (
        <Power className="h-4 w-4" />
      )}
      {pending
        ? "Actualizando…"
        : active
          ? "Desactivar material"
          : "Reactivar material"}
    </Button>
  );
}
