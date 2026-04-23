"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { ALL_STATUSES, STATUS_LABELS } from "@/lib/orders/status";

export function OrdersFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();

  const urlStatus = sp.get("status") ?? "";
  const urlQuery = sp.get("q") ?? "";

  const [query, setQuery] = useState(urlQuery);

  // Si la URL cambia desde afuera (botón back, navegación), sincronizar.
  useEffect(() => {
    setQuery(urlQuery);
  }, [urlQuery]);

  // Debounce para no spam-ear router.replace en cada keystroke.
  useEffect(() => {
    if (query === urlQuery) return;
    const timeout = setTimeout(() => {
      pushParam("q", query);
    }, 200);
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  function pushParam(key: string, value: string | null) {
    const next = new URLSearchParams(sp.toString());
    if (!value || value.length === 0) next.delete(key);
    else next.set(key, value);
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  function toggleStatus(s: string) {
    pushParam("status", urlStatus === s ? null : s);
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <Search
          aria-hidden
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
        />
        <input
          type="text"
          inputMode="search"
          enterKeyHint="search"
          placeholder="Buscar por cliente…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="flex h-12 w-full rounded-xl border border-border bg-background pl-9 pr-10 text-base placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1"
        />
        {query.length > 0 ? (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Limpiar búsqueda"
            className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground active:bg-muted"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        <Chip
          label="Todos"
          active={!urlStatus}
          onClick={() => pushParam("status", null)}
        />
        {ALL_STATUSES.map((s) => (
          <Chip
            key={s}
            label={STATUS_LABELS[s]}
            active={urlStatus === s}
            onClick={() => toggleStatus(s)}
          />
        ))}
      </div>
    </div>
  );
}

function Chip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "shrink-0 rounded-full border px-3 py-2 text-xs font-medium whitespace-nowrap",
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border text-muted-foreground active:bg-muted"
      )}
    >
      {label}
    </button>
  );
}
