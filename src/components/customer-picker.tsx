"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Plus, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type Customer = { id: string; name: string; phone: string | null };

interface CustomerPickerProps {
  /** Nombre del campo hidden para submits de form nativos */
  name?: string;
  /** Valor inicial (customer_id) */
  defaultValue?: string;
  /** Callback opcional cuando cambia la selección */
  onChange?: (id: string) => void;
  /** Semilla opcional para evitar un fetch inicial */
  initialCustomers?: Customer[];
}

export function CustomerPicker({
  name = "customer_id",
  defaultValue = "",
  onChange,
  initialCustomers = [],
}: CustomerPickerProps) {
  const [customers, setCustomers] = useState<Customer[]>(initialCustomers);
  const [selected, setSelected] = useState<string>(defaultValue);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const firstInputRef = useRef<HTMLInputElement>(null);

  // El portal sólo puede renderizarse en el cliente — evita anidar
  // <form> dentro de <form> cuando el picker se usa en otro form.
  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (initialCustomers.length > 0) return;
    const supabase = createClient();
    supabase
      .from("customers")
      .select("id, name, phone")
      .order("name", { ascending: true })
      .then(({ data }) => {
        if (data) setCustomers(data);
      });
  }, [initialCustomers.length]);

  function selectCustomer(id: string) {
    setSelected(id);
    onChange?.(id);
  }

  function openDialog() {
    setError(null);
    dialogRef.current?.showModal();
    setTimeout(() => firstInputRef.current?.focus(), 10);
  }

  function closeDialog() {
    dialogRef.current?.close();
  }

  async function handleQuickCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // Capturar refs ANTES de cualquier await — React 19 puede nulificar
    // e.currentTarget una vez que el handler devuelve la promesa.
    const form = e.currentTarget;
    setError(null);
    const formData = new FormData(form);
    const nameValue = (formData.get("name") as string | null)?.trim() ?? "";
    const phoneValue =
      (formData.get("phone") as string | null)?.trim() ?? "";
    if (!nameValue) {
      setError("El nombre es obligatorio");
      return;
    }

    setCreating(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { data, error: insertError } = await supabase
      .from("customers")
      .insert({
        name: nameValue,
        phone: phoneValue.length > 0 ? phoneValue : null,
        created_by: user?.id ?? null,
      })
      .select("id, name, phone")
      .single();
    setCreating(false);

    if (insertError || !data) {
      setError(insertError?.message ?? "No se pudo crear el cliente");
      return;
    }

    setCustomers((prev) =>
      [...prev, data].sort((a, b) => a.name.localeCompare(b.name))
    );
    selectCustomer(data.id);
    // Resetea y cierra de forma defensiva — si form fue desmontado,
    // no rompemos el flujo.
    try {
      form.reset();
    } catch {
      /* noop */
    }
    closeDialog();
  }

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor="customer-select">Cliente</Label>
      <div className="flex gap-2">
        <select
          id="customer-select"
          name={name}
          required
          value={selected}
          onChange={(e) => selectCustomer(e.target.value)}
          className={cn(
            "flex h-12 flex-1 min-w-0 rounded-xl border border-border bg-background px-3 text-base",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1"
          )}
        >
          <option value="" disabled>
            — seleccionar cliente —
          </option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
              {c.phone ? ` · ${c.phone}` : ""}
            </option>
          ))}
        </select>
        <Button
          type="button"
          variant="secondary"
          size="md"
          onClick={openDialog}
          aria-label="Nuevo cliente"
        >
          <Plus className="h-4 w-4" />
          Nuevo
        </Button>
      </div>

      {mounted
        ? createPortal(
            <dialog
              ref={dialogRef}
              className="w-[min(92vw,28rem)] rounded-2xl border border-border bg-background p-0 backdrop:bg-black/50"
              onCancel={(e) => {
                e.preventDefault();
                closeDialog();
              }}
            >
              <form
                onSubmit={handleQuickCreate}
                className="flex flex-col gap-4 p-5"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-semibold">Nuevo cliente</h2>
                    <p className="text-xs text-muted-foreground">
                      Alta rápida desde el pedido.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={closeDialog}
                    aria-label="Cerrar"
                    className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor="qa-name">Nombre</Label>
                  <Input
                    id="qa-name"
                    ref={firstInputRef}
                    name="name"
                    required
                    placeholder="Ej: Juan Pérez"
                    autoComplete="off"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor="qa-phone">Teléfono</Label>
                  <Input
                    id="qa-phone"
                    name="phone"
                    type="tel"
                    inputMode="tel"
                    placeholder="Opcional"
                    autoComplete="off"
                  />
                </div>

                {error ? (
                  <p
                    role="alert"
                    className="text-sm text-[var(--status-cancelado)]"
                  >
                    {error}
                  </p>
                ) : null}

                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={closeDialog}
                    disabled={creating}
                  >
                    Cancelar
                  </Button>
                  <Button type="submit" disabled={creating}>
                    {creating ? "Creando…" : "Crear"}
                  </Button>
                </div>
              </form>
            </dialog>,
            document.body
          )
        : null}
    </div>
  );
}
