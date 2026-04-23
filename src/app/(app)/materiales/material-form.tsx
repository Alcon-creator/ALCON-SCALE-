"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { upsertMaterialAction, type MaterialFormState } from "./actions";

interface MaterialFormProps {
  initial?: {
    id: string;
    name: string;
    supplier: string | null;
    avg_minutes_per_hoja: string | number;
  };
}

export function MaterialForm({ initial }: MaterialFormProps) {
  const [state, formAction, pending] = useActionState<
    MaterialFormState,
    FormData
  >(upsertMaterialAction, null);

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
          placeholder="Ej: Melamina Blanca 18mm"
          autoComplete="off"
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="supplier">Proveedor</Label>
        <Input
          id="supplier"
          name="supplier"
          defaultValue={initial?.supplier ?? ""}
          placeholder="Ej: Sobolma (opcional)"
          autoComplete="off"
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="avg_minutes_per_hoja">Minutos por HOJA</Label>
        <Input
          id="avg_minutes_per_hoja"
          name="avg_minutes_per_hoja"
          type="number"
          inputMode="decimal"
          step="0.1"
          min="0.1"
          required
          defaultValue={initial?.avg_minutes_per_hoja ?? ""}
          placeholder="Ej: 25"
        />
        <p className="text-xs text-muted-foreground">
          Tiempo promedio de corte por HOJA. Ajustable con la experiencia.
        </p>
      </div>

      <div className="rounded-xl border border-border bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
        Unidad:{" "}
        <span className="font-semibold text-foreground">HOJA</span> — no
        editable (convención ALCON).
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
            : "Crear material"}
      </Button>
    </form>
  );
}
