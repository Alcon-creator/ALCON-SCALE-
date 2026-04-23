"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, CalendarDays, Move } from "lucide-react";
import { createPortal } from "react-dom";
import { useLongPress } from "@/hooks/use-long-press";
import {
  BUSINESS_END_HOUR,
  BUSINESS_START_HOUR,
  HOUR_HEIGHT_PX,
  TIMELINE_HEIGHT_PX,
  addDays,
  blockHeightPx,
  blockTopPx,
  formatLaPazDateLong,
  formatLaPazTime,
  nowOffsetPx,
  todayLaPazDateString,
} from "@/lib/orders/agenda";
import {
  STATUS_LABELS,
  type OrderStatus,
} from "@/lib/orders/status";
import { cn } from "@/lib/utils";

type AgendaBlock = {
  id: string;
  order_id: string;
  code: string;
  customer_name: string;
  status: OrderStatus;
  start_datetime: string;
  end_datetime: string;
};

const STATUS_BLOCK_CLASSES: Record<OrderStatus, string> = {
  recibido:
    "bg-[var(--status-recibido)]/15 border-[var(--status-recibido)] text-[var(--status-recibido)]",
  confirmado:
    "bg-[var(--status-confirmado)]/15 border-[var(--status-confirmado)] text-[var(--status-confirmado)]",
  programado:
    "bg-[var(--status-programado)]/15 border-[var(--status-programado)] text-[var(--status-programado)]",
  en_corte:
    "bg-[var(--status-en-corte)]/20 border-[var(--status-en-corte)] text-[var(--status-en-corte)]",
  listo:
    "bg-[var(--status-listo)]/15 border-[var(--status-listo)] text-[var(--status-listo)]",
  entregado:
    "bg-[var(--status-entregado)]/10 border-[var(--status-entregado)]/60 text-[var(--status-entregado)]",
  cancelado:
    "bg-[var(--status-cancelado)]/10 border-[var(--status-cancelado)]/60 text-[var(--status-cancelado)]",
};

const HOUR_LABEL_WIDTH_PX = 56;

export function AgendaView({
  date,
  blocks,
}: {
  date: string;
  blocks: AgendaBlock[];
}) {
  const router = useRouter();
  const today = todayLaPazDateString();
  const isToday = date === today;
  const [nowPx, setNowPx] = useState<number | null>(null);
  const [menuBlock, setMenuBlock] = useState<AgendaBlock | null>(null);

  useEffect(() => {
    if (!isToday) {
      setNowPx(null);
      return;
    }
    const update = () => setNowPx(nowOffsetPx());
    update();
    const interval = setInterval(update, 60 * 1000);
    return () => clearInterval(interval);
  }, [isToday]);

  function navigate(delta: number) {
    const nextDate = addDays(date, delta);
    router.push(`/agenda?date=${nextDate}`);
  }

  return (
    <>
      {/* Toolbar de fecha */}
      <div className="flex items-center justify-between gap-2 border-b border-border bg-background px-4 py-3">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Día anterior"
          className="flex h-11 w-11 items-center justify-center rounded-full active:bg-muted"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <div className="flex flex-col items-center">
          <span className="text-sm font-medium capitalize">
            {formatLaPazDateLong(date)}
          </span>
          {!isToday ? (
            <button
              type="button"
              onClick={() => router.push(`/agenda?date=${today}`)}
              className="mt-0.5 inline-flex items-center gap-1 text-xs text-primary"
            >
              <CalendarDays className="h-3 w-3" /> Ir a hoy
            </button>
          ) : (
            <span className="mt-0.5 inline-flex items-center gap-1 text-xs text-muted-foreground">
              <CalendarDays className="h-3 w-3" /> Hoy
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => navigate(1)}
          aria-label="Día siguiente"
          className="flex h-11 w-11 items-center justify-center rounded-full active:bg-muted"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {/* Timeline scrolleable */}
      <div className="relative flex-1 overflow-y-auto">
        <div
          className="relative"
          style={{ height: TIMELINE_HEIGHT_PX + 16 }}
        >
          {/* Líneas de hora + labels */}
          {Array.from({
            length: BUSINESS_END_HOUR - BUSINESS_START_HOUR + 1,
          }).map((_, i) => {
            const hour = BUSINESS_START_HOUR + i;
            const top = i * HOUR_HEIGHT_PX;
            return (
              <div
                key={hour}
                className="pointer-events-none absolute left-0 right-0 flex items-start"
                style={{ top }}
              >
                <span
                  className="sticky left-0 -translate-y-1/2 px-2 text-[11px] font-medium text-muted-foreground"
                  style={{ width: HOUR_LABEL_WIDTH_PX }}
                >
                  {String(hour).padStart(2, "0")}:00
                </span>
                <div className="flex-1 border-t border-border/60" />
              </div>
            );
          })}

          {/* Marca "ahora" */}
          {nowPx !== null ? (
            <div
              className="pointer-events-none absolute left-0 right-0 z-20 flex items-center"
              style={{ top: nowPx }}
            >
              <span
                className="sticky left-0 rounded-md bg-[var(--status-cancelado)] px-1.5 py-0.5 text-[10px] font-bold text-white shadow-sm"
                style={{ marginLeft: 4 }}
              >
                AHORA
              </span>
              <div className="ml-1 h-[2px] flex-1 bg-[var(--status-cancelado)]" />
            </div>
          ) : null}

          {/* Bloques de pedidos */}
          <div
            className="absolute inset-y-0 right-3 z-10"
            style={{ left: HOUR_LABEL_WIDTH_PX + 8 }}
          >
            {blocks.length === 0 ? null : (
              blocks.map((b) => (
                <AgendaBlockCard
                  key={b.id}
                  block={b}
                  onTap={() => router.push(`/pedidos/${b.order_id}`)}
                  onLongPress={() => setMenuBlock(b)}
                />
              ))
            )}
          </div>
        </div>

        {/* Empty state overlay */}
        {blocks.length === 0 ? (
          <div className="pointer-events-none absolute inset-x-0 top-20 flex flex-col items-center gap-1 text-center text-xs text-muted-foreground">
            <span className="rounded-full border border-dashed border-border bg-background/80 px-3 py-1.5">
              Sin pedidos programados este día
            </span>
          </div>
        ) : null}
      </div>

      {/* Sheet de acciones (long-press) */}
      {menuBlock ? (
        <BlockActionsSheet
          block={menuBlock}
          onClose={() => setMenuBlock(null)}
        />
      ) : null}
    </>
  );
}

// ------------------------------------------------------------
// Block
// ------------------------------------------------------------
function AgendaBlockCard({
  block,
  onTap,
  onLongPress,
}: {
  block: AgendaBlock;
  onTap: () => void;
  onLongPress: () => void;
}) {
  const top = blockTopPx(block.start_datetime);
  const height = blockHeightPx(block.start_datetime, block.end_datetime);
  const handlers = useLongPress({ onTap, onLongPress });

  const classes = STATUS_BLOCK_CLASSES[block.status];
  const startLabel = formatLaPazTime(block.start_datetime);
  const endLabel = formatLaPazTime(block.end_datetime);
  const isShort = height < 48;

  return (
    <button
      type="button"
      {...handlers}
      className={cn(
        "absolute left-0 right-0 flex flex-col items-start gap-0.5 overflow-hidden rounded-xl border-l-4 border px-2.5 py-1.5 text-left",
        "transition-transform active:scale-[0.99]",
        "touch-none",
        classes
      )}
      style={{ top, height: Math.max(height, 28) }}
      aria-label={`Pedido ${block.code} para ${block.customer_name} — ${startLabel} a ${endLabel}`}
    >
      <div className="flex w-full items-baseline justify-between gap-2">
        <span className="truncate text-xs font-semibold text-foreground">
          {block.customer_name}
        </span>
        <span className="shrink-0 text-[10px] font-medium">
          {startLabel}
        </span>
      </div>
      {!isShort ? (
        <span className="text-[10px] text-muted-foreground">
          {block.code} · {STATUS_LABELS[block.status]}
        </span>
      ) : null}
    </button>
  );
}

// ------------------------------------------------------------
// Action sheet for long-press
// ------------------------------------------------------------
function BlockActionsSheet({
  block,
  onClose,
}: {
  block: AgendaBlock;
  onClose: () => void;
}) {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/40"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-t-3xl border border-border bg-background p-4 pb-8 shadow-lg"
        style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 1rem)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-muted" />
        <div className="mb-3">
          <p className="text-sm font-semibold">{block.customer_name}</p>
          <p className="text-xs text-muted-foreground">
            {block.code} · {formatLaPazTime(block.start_datetime)}–
            {formatLaPazTime(block.end_datetime)}
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              router.push(
                `/pendientes/${block.order_id}/programar?mode=reschedule`
              );
            }}
            className="flex h-12 items-center gap-3 rounded-xl border border-border px-4 text-left text-sm font-medium active:bg-muted"
          >
            <Move className="h-4 w-4" />
            Mover a otro horario
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              router.push(`/pedidos/${block.order_id}`);
            }}
            className="flex h-12 items-center justify-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground"
          >
            Ver pedido
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 items-center justify-center rounded-xl text-sm text-muted-foreground active:bg-muted"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
