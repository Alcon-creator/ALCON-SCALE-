"use client";

import { useActionState, useEffect, useRef } from "react";
import { Ban, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cancelOrderAction, type CancelState } from "../actions";

export function CancelDialog({ orderId }: { orderId: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [state, formAction, pending] = useActionState<CancelState, FormData>(
    cancelOrderAction,
    null
  );

  function open() {
    dialogRef.current?.showModal();
  }
  function close() {
    if (!pending) dialogRef.current?.close();
  }

  // Si la action devuelve éxito (redirect ya cerró el ciclo) o error, no
  // necesitamos cerrar manualmente. Pero al fallar, dejamos el modal abierto
  // para que el usuario vea el error.
  useEffect(() => {
    if (state && !state.error) {
      // success — el redirect ocurre antes; este código no suele correr.
      dialogRef.current?.close();
    }
  }, [state]);

  return (
    <>
      <Button
        type="button"
        variant="secondary"
        size="md"
        onClick={open}
        className="text-[var(--status-cancelado)] border-[var(--status-cancelado)]/30"
      >
        <Ban className="h-4 w-4" />
        Cancelar pedido
      </Button>

      <dialog
        ref={dialogRef}
        className="w-[min(92vw,28rem)] rounded-2xl border border-border bg-background p-0"
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
      >
        <form action={formAction} className="flex flex-col gap-4 p-5">
          <input type="hidden" name="id" value={orderId} />

          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold">Cancelar pedido</h2>
              <p className="text-xs text-muted-foreground">
                Indica el motivo. Esta acción no es reversible desde la app.
              </p>
            </div>
            <button
              type="button"
              onClick={close}
              aria-label="Cerrar"
              className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="cancel-reason">Motivo</Label>
            <Textarea
              id="cancel-reason"
              name="reason"
              required
              minLength={3}
              placeholder="Ej: Cliente cambió de opinión, no se pudo conseguir material…"
            />
          </div>

          {state?.error ? (
            <p role="alert" className="text-sm text-[var(--status-cancelado)]">
              {state.error}
            </p>
          ) : null}

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={close}
              disabled={pending}
            >
              Atrás
            </Button>
            <Button type="submit" variant="destructive" disabled={pending}>
              {pending ? "Cancelando…" : "Sí, cancelar"}
            </Button>
          </div>
        </form>
      </dialog>
    </>
  );
}
