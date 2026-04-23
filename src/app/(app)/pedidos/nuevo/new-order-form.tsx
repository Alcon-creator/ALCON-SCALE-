"use client";

import { useActionState, useMemo, useState } from "react";
import { Plus, Trash2, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CustomerPicker } from "@/components/customer-picker";
import { formatDuration, roundUpToQuarter } from "@/lib/orders/status";
import {
  createOrderAction,
  updateOrderAction,
  type OrderFormState,
} from "../actions";

type Material = {
  id: string;
  name: string;
  supplier: string | null;
  avg_minutes_per_hoja: number;
};

type Customer = { id: string; name: string; phone: string | null };

type ItemDraft = {
  key: string;
  material_id: string;
  hoja_count: string;
  ancho: string;
  largo: string;
  espesor: string;
};

type SerializedItem = {
  material_id: string;
  hoja_count: number;
  dimensions: {
    ancho?: number;
    largo?: number;
    espesor?: number;
  };
};

function makeEmptyItem(): ItemDraft {
  return {
    key:
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : Math.random().toString(36).slice(2),
    material_id: "",
    hoja_count: "",
    ancho: "",
    largo: "",
    espesor: "",
  };
}

function parsePositiveInt(v: string): number | null {
  const n = parseInt(v, 10);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function parsePositiveFloat(v: string): number | null {
  const n = parseFloat(v);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function serializeItems(drafts: ItemDraft[]): SerializedItem[] {
  return drafts
    .map((it) => {
      const hoja = parsePositiveInt(it.hoja_count);
      if (!it.material_id || hoja === null) return null;
      const dims: SerializedItem["dimensions"] = {};
      const ancho = parsePositiveFloat(it.ancho);
      const largo = parsePositiveFloat(it.largo);
      const espesor = parsePositiveFloat(it.espesor);
      if (ancho !== null) dims.ancho = ancho;
      if (largo !== null) dims.largo = largo;
      if (espesor !== null) dims.espesor = espesor;
      return {
        material_id: it.material_id,
        hoja_count: hoja,
        dimensions: dims,
      } satisfies SerializedItem;
    })
    .filter((x): x is SerializedItem => x !== null);
}

interface NewOrderFormProps {
  materials: Material[];
  customers: Customer[];
  mode?: "create" | "edit";
  initial?: {
    id: string;
    customer_id: string;
    delivery_date: string | null;
    notes: string | null;
    items: Array<{
      material_id: string;
      hoja_count: number;
      dimensions: {
        ancho?: number;
        largo?: number;
        espesor?: number;
      } | null;
    }>;
  };
}

export function NewOrderForm({
  materials,
  customers,
  mode = "create",
  initial,
}: NewOrderFormProps) {
  const action = mode === "edit" ? updateOrderAction : createOrderAction;
  const [state, formAction, pending] = useActionState<
    OrderFormState,
    FormData
  >(action, null);

  const [items, setItems] = useState<ItemDraft[]>(() => {
    if (initial && initial.items.length > 0) {
      return initial.items.map((it) => ({
        key:
          typeof crypto !== "undefined" && crypto.randomUUID
            ? crypto.randomUUID()
            : Math.random().toString(36).slice(2),
        material_id: it.material_id,
        hoja_count: String(it.hoja_count),
        ancho: it.dimensions?.ancho ? String(it.dimensions.ancho) : "",
        largo: it.dimensions?.largo ? String(it.dimensions.largo) : "",
        espesor: it.dimensions?.espesor ? String(it.dimensions.espesor) : "",
      }));
    }
    return [makeEmptyItem()];
  });

  const materialMap = useMemo(() => {
    const m = new Map<string, Material>();
    for (const mat of materials) m.set(mat.id, mat);
    return m;
  }, [materials]);

  const { totalMinutes, hasValidItem } = useMemo(() => {
    let total = 0;
    let valid = false;
    for (const it of items) {
      const mat = materialMap.get(it.material_id);
      const hoja = parsePositiveInt(it.hoja_count);
      if (mat && hoja !== null) {
        total += hoja * Number(mat.avg_minutes_per_hoja);
        valid = true;
      }
    }
    return { totalMinutes: roundUpToQuarter(total), hasValidItem: valid };
  }, [items, materialMap]);

  const serializedItems = useMemo(() => serializeItems(items), [items]);

  function update(key: string, patch: Partial<ItemDraft>) {
    setItems((prev) =>
      prev.map((i) => (i.key === key ? { ...i, ...patch } : i))
    );
  }
  function addItem() {
    setItems((prev) => [...prev, makeEmptyItem()]);
  }
  function removeItem(key: string) {
    setItems((prev) =>
      prev.length > 1 ? prev.filter((i) => i.key !== key) : prev
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-5 pb-24">
      {mode === "edit" && initial ? (
        <input type="hidden" name="id" value={initial.id} />
      ) : null}

      {/* Datos generales */}
      <div className="flex flex-col gap-4 rounded-2xl border border-border p-4">
        <CustomerPicker
          defaultValue={initial?.customer_id}
          initialCustomers={customers}
        />

        <div className="flex flex-col gap-2">
          <Label htmlFor="delivery_date">Fecha de entrega comprometida</Label>
          <Input
            id="delivery_date"
            name="delivery_date"
            type="date"
            defaultValue={initial?.delivery_date ?? ""}
          />
          <p className="text-xs text-muted-foreground">
            Opcional. Fecha prometida al cliente.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="notes">Notas</Label>
          <Textarea
            id="notes"
            name="notes"
            defaultValue={initial?.notes ?? ""}
            placeholder="Opcional — detalles especiales, ubicación, etc."
          />
        </div>
      </div>

      {/* Items */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Items</h2>
          <span className="text-xs text-muted-foreground">
            {items.length} item{items.length === 1 ? "" : "s"}
          </span>
        </div>

        {items.map((item, index) => (
          <div
            key={item.key}
            className="flex flex-col gap-3 rounded-2xl border border-border p-4"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">
                Item {index + 1}
              </span>
              {items.length > 1 ? (
                <button
                  type="button"
                  onClick={() => removeItem(item.key)}
                  aria-label="Quitar item"
                  className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--status-cancelado)] hover:bg-[var(--status-cancelado)]/10"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              ) : null}
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor={`material-${item.key}`}>Material</Label>
              <select
                id={`material-${item.key}`}
                value={item.material_id}
                onChange={(e) => update(item.key, { material_id: e.target.value })}
                required
                className="flex h-12 rounded-xl border border-border bg-background px-3 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1"
              >
                <option value="" disabled>
                  — seleccionar material —
                </option>
                {materials.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                    {m.supplier ? ` · ${m.supplier}` : ""} —{" "}
                    {m.avg_minutes_per_hoja} min/HOJA
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor={`hojas-${item.key}`}>Cantidad (HOJAs)</Label>
              <Input
                id={`hojas-${item.key}`}
                type="number"
                inputMode="numeric"
                min="1"
                step="1"
                required
                value={item.hoja_count}
                onChange={(e) =>
                  update(item.key, { hoja_count: e.target.value })
                }
                placeholder="Ej: 3"
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label>Dimensiones (opcional)</Label>
              <div className="grid grid-cols-3 gap-2">
                <Input
                  aria-label="Ancho (mm)"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  value={item.ancho}
                  onChange={(e) =>
                    update(item.key, { ancho: e.target.value })
                  }
                  placeholder="Ancho"
                />
                <Input
                  aria-label="Largo (mm)"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  value={item.largo}
                  onChange={(e) =>
                    update(item.key, { largo: e.target.value })
                  }
                  placeholder="Largo"
                />
                <Input
                  aria-label="Espesor (mm)"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  value={item.espesor}
                  onChange={(e) =>
                    update(item.key, { espesor: e.target.value })
                  }
                  placeholder="Espesor"
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Ancho / Largo / Espesor. Se guardan tal cual ingresás.
              </p>
            </div>
          </div>
        ))}

        <Button
          type="button"
          variant="secondary"
          size="md"
          onClick={addItem}
          className="self-start"
        >
          <Plus className="h-4 w-4" />
          Agregar otro item
        </Button>
      </div>

      {/* Resumen duración */}
      <div className="flex items-center gap-3 rounded-2xl border border-primary/20 bg-primary/5 p-4">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Clock className="h-5 w-5" />
        </div>
        <div className="flex flex-1 flex-col">
          <p className="text-xs text-muted-foreground">
            Duración estimada (redondeada a 15 min)
          </p>
          <p className="text-lg font-semibold">
            {hasValidItem ? formatDuration(totalMinutes) : "—"}
          </p>
        </div>
      </div>

      {/* Hidden inputs */}
      <input
        type="hidden"
        name="items"
        value={JSON.stringify(serializedItems)}
      />

      {state?.error ? (
        <p role="alert" className="text-sm text-[var(--status-cancelado)]">
          {state.error}
        </p>
      ) : null}

      <Button
        type="submit"
        size="lg"
        disabled={pending || !hasValidItem || serializedItems.length === 0}
      >
        {pending
          ? "Guardando…"
          : mode === "edit"
            ? "Guardar cambios"
            : "Crear pedido"}
      </Button>
    </form>
  );
}
