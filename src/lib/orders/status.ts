import type { Database } from "@/types/database";

export type OrderStatus = Database["public"]["Enums"]["order_status"];

export const STATUS_LABELS: Record<OrderStatus, string> = {
  recibido: "Recibido",
  confirmado: "Confirmado",
  programado: "Programado",
  en_corte: "En corte",
  listo: "Listo",
  entregado: "Entregado",
  cancelado: "Cancelado",
};

/**
 * Clases Tailwind para el badge. Los colores derivan de globals.css
 * (variables --status-*).
 */
export const STATUS_BADGE_CLASSES: Record<OrderStatus, string> = {
  recibido:
    "bg-[var(--status-recibido)]/15 text-[var(--status-recibido)] border-[var(--status-recibido)]/30",
  confirmado:
    "bg-[var(--status-confirmado)]/15 text-[var(--status-confirmado)] border-[var(--status-confirmado)]/30",
  programado:
    "bg-[var(--status-programado)]/15 text-[var(--status-programado)] border-[var(--status-programado)]/30",
  en_corte:
    "bg-[var(--status-en-corte)]/15 text-[var(--status-en-corte)] border-[var(--status-en-corte)]/30",
  listo:
    "bg-[var(--status-listo)]/15 text-[var(--status-listo)] border-[var(--status-listo)]/30",
  entregado:
    "bg-[var(--status-entregado)]/15 text-[var(--status-entregado)] border-[var(--status-entregado)]/30",
  cancelado:
    "bg-[var(--status-cancelado)]/15 text-[var(--status-cancelado)] border-[var(--status-cancelado)]/30",
};

/**
 * Siguiente estado "forward" según el workflow estándar.
 * null significa que no hay avance manual disponible.
 */
export const NEXT_STATUS: Record<OrderStatus, OrderStatus | null> = {
  recibido: "confirmado",
  confirmado: "programado", // en UI generalmente pasa a programado via tap-to-assign
  programado: "en_corte",
  en_corte: "listo",
  listo: "entregado",
  entregado: null,
  cancelado: null,
};

export const NEXT_STATUS_LABELS: Partial<Record<OrderStatus, string>> = {
  recibido: "Confirmar",
  programado: "Iniciar corte",
  en_corte: "Marcar listo",
  listo: "Marcar entregado",
};

export const ALL_STATUSES: OrderStatus[] = [
  "recibido",
  "confirmado",
  "programado",
  "en_corte",
  "listo",
  "entregado",
  "cancelado",
];

export function formatDuration(totalMinutes: number): string {
  if (!Number.isFinite(totalMinutes) || totalMinutes <= 0) return "0 min";
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}min`;
}

/**
 * Redondea hacia arriba al múltiplo de 15 minutos superior.
 * Convención ALCON: los slots de la máquina se cotizan en bloques de 15 min.
 */
export function roundUpToQuarter(minutes: number): number {
  if (minutes <= 0) return 0;
  return Math.ceil(minutes / 15) * 15;
}
