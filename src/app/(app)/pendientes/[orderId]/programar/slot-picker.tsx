"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Calendar, CheckCircle2, X, AlertTriangle } from "lucide-react";
import {
  BUSINESS_END_HOUR,
  BUSINESS_START_HOUR,
  formatLaPazDateLong,
  formatLaPazTime,
  laPazToUtcISO,
} from "@/lib/orders/agenda";
import { formatDuration } from "@/lib/orders/status";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  scheduleOrderAction,
  type ScheduleActionState,
} from "./actions";

type ExistingBlock = {
  id: string;
  start_epoch: number;
  end_epoch: number;
  customer_name: string;
  code: string;
};

type DayCandidates = {
  date: string;
  existing: ExistingBlock[];
  candidates: Array<{
    hour: number;
    minute: number;
    startIso: string;
    endIso: string;
  }>;
};

interface SlotPickerProps {
  orderId: string;
  mode: "create" | "reschedule";
  durationMinutes: number;
  customerName: string;
  code: string;
  days: DayCandidates[];
  currentStartIso?: string | null;
  currentEndIso?: string | null;
}

export function SlotPicker({
  orderId,
  mode,
  durationMinutes,
  customerName,
  code,
  days,
  currentStartIso,
  currentEndIso,
}: SlotPickerProps) {
  const [selected, setSelected] = useState<{
    date: string;
    startIso: string;
    endIso: string;
  } | null>(null);

  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const totalCandidates = useMemo(
    () => days.reduce((acc, d) => acc + d.candidates.length, 0),
    [days]
  );

  return (
    <div className="flex flex-col gap-4 p-4 pb-8">
      {/* Info del pedido */}
      <div className="flex items-center gap-4 rounded-2xl border border-primary/30 bg-primary/5 p-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
          <Calendar className="h-5 w-5" />
        </div>
        <div className="flex flex-1 flex-col">
          <p className="text-xs text-muted-foreground">
            {mode === "reschedule" ? "Mover pedido" : "Programar pedido"}
          </p>
          <p className="font-semibold">{customerName}</p>
          <p className="text-xs text-muted-foreground">
            {code} · {formatDuration(durationMinutes)}
          </p>
        </div>
      </div>

      {mode === "reschedule" && currentStartIso && currentEndIso ? (
        <div className="rounded-xl border border-border bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
          Actualmente programado para{" "}
          <span className="font-medium text-foreground">
            {formatLaPazTime(currentStartIso)}–
            {formatLaPazTime(currentEndIso)}
          </span>
        </div>
      ) : null}

      {totalCandidates === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-[var(--status-en-corte)]/40 bg-[var(--status-en-corte)]/5 p-6 text-center text-sm text-[var(--status-en-corte)]">
          <AlertTriangle className="h-5 w-5" />
          <p className="font-medium">
            No hay slots libres los próximos 7 días
          </p>
          <p className="text-xs">
            Liberá un slot reprogramando otro pedido desde la agenda.
          </p>
        </div>
      ) : null}

      {/* Días con slots */}
      <div className="flex flex-col gap-4">
        {days.map((day) => (
          <DayCard
            key={day.date}
            day={day}
            onSelect={(c) =>
              setSelected({
                date: day.date,
                startIso: c.startIso,
                endIso: c.endIso,
              })
            }
          />
        ))}
      </div>

      {/* Modal de confirmación portal'd */}
      {mounted && selected
        ? createPortal(
            <ConfirmDialog
              orderId={orderId}
              mode={mode}
              customerName={customerName}
              code={code}
              durationMinutes={durationMinutes}
              date={selected.date}
              startIso={selected.startIso}
              endIso={selected.endIso}
              onClose={() => setSelected(null)}
            />,
            document.body
          )
        : null}
    </div>
  );
}

// ------------------------------------------------------------
// DayCard
// ------------------------------------------------------------
function DayCard({
  day,
  onSelect,
}: {
  day: DayCandidates;
  onSelect: (c: DayCandidates["candidates"][number]) => void;
}) {
  const hasCandidates = day.candidates.length > 0;

  // Agrupar candidatos por hora para mejor visualización
  const grouped = useMemo(() => {
    const map = new Map<number, DayCandidates["candidates"]>();
    for (const c of day.candidates) {
      const bucket = map.get(c.hour) ?? [];
      bucket.push(c);
      map.set(c.hour, bucket);
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [day.candidates]);

  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-border bg-background p-4">
      <header className="flex items-center justify-between">
        <h3 className="text-sm font-semibold capitalize">
          {formatLaPazDateLong(day.date)}
        </h3>
        <span
          className={cn(
            "inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium",
            hasCandidates
              ? "border-[var(--status-listo)]/40 bg-[var(--status-listo)]/10 text-[var(--status-listo)]"
              : "border-border text-muted-foreground"
          )}
        >
          {hasCandidates
            ? `${day.candidates.length} slot${day.candidates.length === 1 ? "" : "s"}`
            : "Sin huecos"}
        </span>
      </header>

      {/* Resumen ocupados */}
      {day.existing.length > 0 ? (
        <div className="flex flex-col gap-1 rounded-xl bg-muted/40 p-2 text-xs text-muted-foreground">
          <span className="font-medium uppercase tracking-wide">
            Ocupado ({day.existing.length})
          </span>
          <ul className="flex flex-wrap gap-1.5">
            {day.existing.map((b) => (
              <li
                key={b.id}
                className="rounded-full bg-background px-2 py-0.5 text-[11px]"
              >
                {formatLaPazTime(new Date(b.start_epoch).toISOString())}–
                {formatLaPazTime(new Date(b.end_epoch).toISOString())} ·{" "}
                {b.customer_name}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {/* Chips de candidatos */}
      {hasCandidates ? (
        <div className="flex flex-col gap-2">
          {grouped.map(([hour, cs]) => (
            <div key={hour} className="flex items-start gap-2">
              <span className="mt-2 w-10 shrink-0 text-xs font-semibold text-muted-foreground">
                {String(hour).padStart(2, "0")}:00
              </span>
              <div className="flex flex-1 flex-wrap gap-2">
                {cs.map((c) => (
                  <button
                    key={c.startIso}
                    type="button"
                    onClick={() => onSelect(c)}
                    className="inline-flex h-10 min-w-[72px] items-center justify-center rounded-xl border border-[var(--status-listo)]/40 bg-[var(--status-listo)]/10 px-3 text-sm font-medium text-[var(--status-listo)] active:scale-95"
                  >
                    {String(c.hour).padStart(2, "0")}:
                    {String(c.minute).padStart(2, "0")}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}

// ------------------------------------------------------------
// ConfirmDialog (modal)
// ------------------------------------------------------------
function ConfirmDialog({
  orderId,
  mode,
  customerName,
  code,
  durationMinutes,
  date,
  startIso,
  endIso,
  onClose,
}: {
  orderId: string;
  mode: "create" | "reschedule";
  customerName: string;
  code: string;
  durationMinutes: number;
  date: string;
  startIso: string;
  endIso: string;
  onClose: () => void;
}) {
  const [state, formAction, pending] = useActionState<
    ScheduleActionState,
    FormData
  >(scheduleOrderAction, null);

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-black/50 sm:items-center"
      onClick={() => (pending ? undefined : onClose())}
    >
      <div
        className="w-full max-w-md rounded-t-3xl border border-border bg-background p-5 pb-6 shadow-lg sm:rounded-2xl"
        style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 1rem)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-muted sm:hidden" />

        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">
              {mode === "reschedule" ? "Mover pedido" : "Confirmar programación"}
            </h2>
            <p className="text-xs text-muted-foreground">
              Se asignará a la máquina principal.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={pending}
            aria-label="Cerrar"
            className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground hover:bg-muted disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-5 flex flex-col gap-2 rounded-2xl border border-border bg-muted/30 p-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-[var(--status-listo)]" />
            <span className="text-sm font-medium">{customerName}</span>
          </div>
          <div className="text-xs text-muted-foreground">{code}</div>
          <div className="text-sm font-semibold capitalize">
            {formatLaPazDateLong(date)}
          </div>
          <div className="text-lg font-bold text-primary">
            {formatLaPazTime(startIso)} – {formatLaPazTime(endIso)}
          </div>
          <div className="text-xs text-muted-foreground">
            Duración: {formatDuration(durationMinutes)}
          </div>
        </div>

        <form action={formAction}>
          <input type="hidden" name="order_id" value={orderId} />
          <input type="hidden" name="start_iso" value={startIso} />
          <input type="hidden" name="end_iso" value={endIso} />

          {state?.error ? (
            <p
              role="alert"
              className="mb-3 rounded-xl border border-[var(--status-cancelado)]/40 bg-[var(--status-cancelado)]/10 p-3 text-sm text-[var(--status-cancelado)]"
            >
              {state.error}
            </p>
          ) : null}

          <div className="flex gap-2">
            <Button
              type="button"
              variant="ghost"
              className="flex-1"
              onClick={onClose}
              disabled={pending}
            >
              Atrás
            </Button>
            <Button type="submit" className="flex-1" disabled={pending}>
              {pending
                ? "Programando…"
                : mode === "reschedule"
                  ? "Confirmar movimiento"
                  : "Confirmar"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ------------------------------------------------------------
// Helper: generar candidatos client-side (usado SOLO para recomputar
// si cambiáramos la duración desde el mismo form; no usado ahora).
// Se exporta por si lo reutilizamos en Paso 10.
// ------------------------------------------------------------
export function generateCandidatesForDay(
  date: string,
  durationMin: number,
  existing: Array<{ start_epoch: number; end_epoch: number }>
): Array<{ hour: number; minute: number; startIso: string; endIso: string }> {
  const candidates: Array<{
    hour: number;
    minute: number;
    startIso: string;
    endIso: string;
  }> = [];
  const STEP = 15;

  for (let h = BUSINESS_START_HOUR; h < BUSINESS_END_HOUR; h++) {
    for (let m = 0; m < 60; m += STEP) {
      const startTotalMin = h * 60 + m;
      const endTotalMin = startTotalMin + durationMin;
      if (endTotalMin > BUSINESS_END_HOUR * 60) continue;

      const endH = Math.floor(endTotalMin / 60);
      const endM = endTotalMin % 60;

      const startIso = laPazToUtcISO(date, h, m);
      const endIso = laPazToUtcISO(date, endH, endM);
      const startEp = new Date(startIso).getTime();
      const endEp = new Date(endIso).getTime();

      const conflict = existing.some(
        (b) => startEp < b.end_epoch && endEp > b.start_epoch
      );
      if (!conflict) {
        candidates.push({ hour: h, minute: m, startIso, endIso });
      }
    }
  }
  return candidates;
}
