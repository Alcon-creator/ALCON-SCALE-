"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { upsertCustomerAction, type CustomerFormState } from "./actions";

interface CustomerFormProps {
  initial?: {
    id: string;
    name: string;
    phone: string | null;
    notes: string | null;
  };
}

export function CustomerForm({ initial }: CustomerFormProps) {
  const [state, formAction, pending] = useActionState<
    CustomerFormState,
    FormData
  >(upsertCustomerAction, null);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {initial ? <input type="hidden" name="id" value={initial.id} /> : null}

      <div className="flex flex-col gap-2">
        <Label htmlFor="name">Nombre</Label>
        <Input
          id="name"
          name="name"
          required
          defaultValue={initial?.name ?? ""}
          placeholder="Ej: Juan Pérez"
          autoComplete="off"
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="phone">Teléfono</Label>
        <Input
          id="phone"
          name="phone"
          type="tel"
          inputMode="tel"
          defaultValue={initial?.phone ?? ""}
          placeholder="Ej: 70000000"
          autoComplete="off"
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="notes">Notas</Label>
        <Textarea
          id="notes"
          name="notes"
          defaultValue={initial?.notes ?? ""}
          placeholder="Opcional — preferencias, historial, referencias…"
        />
      </div>

      {state?.error ? (
        <p role="alert" className="text-sm text-[var(--status-cancelado)]">
          {state.error}
        </p>
      ) : null}

      <Button type="submit" size="lg" disabled={pending}>
        {pending
          ? "Guardando…"
          : initial
            ? "Guardar cambios"
            : "Crear cliente"}
      </Button>
    </form>
  );
}
