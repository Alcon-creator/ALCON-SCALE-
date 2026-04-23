"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, X, ClipboardList, UserPlus } from "lucide-react";
import { cn } from "@/lib/utils";

const FAB_OPTIONS = [
  {
    href: "/pedidos/nuevo",
    label: "Nuevo pedido",
    Icon: ClipboardList,
  },
  {
    href: "/clientes/nuevo",
    label: "Nuevo cliente",
    Icon: UserPlus,
  },
] as const;

/**
 * FAB flotante con speed-dial.
 *
 * Estrategia anti-bug-móvil:
 * - Cuando cerrado, SÓLO existe el botón en el DOM. Nada de wrappers ni
 *   elementos fullscreen con pointer-events-none (causan bugs de hit-testing
 *   en iOS/Android Safari).
 * - Cuando abierto, 3 elementos fixed independientes: backdrop, opciones,
 *   botón. Sin anidación.
 */
export function FabMenu() {
  const [open, setOpen] = useState(false);

  const close = () => setOpen(false);
  const toggle = () => setOpen((v) => !v);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      {open ? (
        <button
          type="button"
          aria-hidden
          tabIndex={-1}
          onClick={close}
          className="fixed inset-0 z-40 bg-black/30"
        />
      ) : null}

      {open ? (
        <div
          className="fixed left-1/2 z-50 flex -translate-x-1/2 flex-col items-end gap-3"
          style={{
            bottom: "calc(env(safe-area-inset-bottom) + 6rem)",
          }}
        >
          {FAB_OPTIONS.map(({ href, label, Icon }) => (
            <Link
              key={href}
              href={href}
              onClick={close}
              className="flex items-center gap-2"
            >
              <span className="rounded-xl bg-foreground px-3 py-1.5 text-xs font-medium text-background shadow-md whitespace-nowrap">
                {label}
              </span>
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-border bg-background text-foreground shadow-md active:scale-95">
                <Icon className="h-5 w-5" />
              </span>
            </Link>
          ))}
        </div>
      ) : null}

      <button
        type="button"
        onClick={toggle}
        aria-label={open ? "Cerrar menú" : "Crear nuevo"}
        aria-expanded={open}
        className={cn(
          "fixed left-1/2 z-50 flex h-14 w-14 -translate-x-1/2 items-center justify-center rounded-full shadow-lg",
          "bg-primary text-primary-foreground ring-4 ring-background",
          "active:scale-95",
          open && "rotate-45"
        )}
        style={{
          bottom: "calc(env(safe-area-inset-bottom) + 1.25rem)",
        }}
      >
        {open ? (
          <X className="h-7 w-7" strokeWidth={2.5} />
        ) : (
          <Plus className="h-7 w-7" strokeWidth={2.5} />
        )}
      </button>
    </>
  );
}
