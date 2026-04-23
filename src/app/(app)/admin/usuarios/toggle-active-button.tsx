"use client";

import { useState, useTransition } from "react";
import { Power, PowerOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { setUserActiveAction } from "./actions";

export function ToggleUserActiveButton({
  userId,
  active,
}: {
  userId: string;
  active: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-1.5">
      <Button
        type="button"
        size="md"
        variant={active ? "secondary" : "primary"}
        disabled={pending}
        className="w-full"
        onClick={() => {
          setError(null);
          startTransition(async () => {
            try {
              await setUserActiveAction(userId, !active);
            } catch (e) {
              setError(
                e instanceof Error ? e.message : "Error al cambiar estado"
              );
            }
          });
        }}
      >
        {active ? (
          <PowerOff className="h-4 w-4" />
        ) : (
          <Power className="h-4 w-4" />
        )}
        {pending
          ? "Actualizando…"
          : active
            ? "Desactivar usuario"
            : "Reactivar usuario"}
      </Button>
      {error ? (
        <p role="alert" className="text-xs text-[var(--status-cancelado)]">
          {error}
        </p>
      ) : null}
    </div>
  );
}
