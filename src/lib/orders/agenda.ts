/**
 * Helpers de agenda — zona horaria La Paz (UTC-4, sin DST).
 *
 * Convenciones:
 * - `dateStr` = "YYYY-MM-DD" en hora La Paz.
 * - Todos los timestamps de DB vienen en UTC.
 * - Horario laboral hardcodeado 08:00–18:00.
 */

export const LA_PAZ_TZ = "America/La_Paz";

export const BUSINESS_START_HOUR = 8;
export const BUSINESS_END_HOUR = 18;
export const HOUR_HEIGHT_PX = 80;
export const TIMELINE_HEIGHT_PX =
  (BUSINESS_END_HOUR - BUSINESS_START_HOUR) * HOUR_HEIGHT_PX;

// ------------------------------------------------------------
// Fecha (día en La Paz)
// ------------------------------------------------------------
export function todayLaPazDateString(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: LA_PAZ_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const next = new Date(Date.UTC(y, m - 1, d + days));
  const yyyy = next.getUTCFullYear();
  const mm = String(next.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(next.getUTCDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function isValidDateString(dateStr: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(dateStr);
}

/**
 * Rango UTC para el día "YYYY-MM-DD" en La Paz.
 * Start: medianoche La Paz → UTC + 4h.
 */
export function laPazDayRange(dateStr: string): { startUtc: Date; endUtc: Date } {
  const [y, m, d] = dateStr.split("-").map(Number);
  const startUtc = new Date(Date.UTC(y, m - 1, d, 4, 0, 0));
  const endUtc = new Date(Date.UTC(y, m - 1, d + 1, 4, 0, 0));
  return { startUtc, endUtc };
}

/**
 * Convierte una hora La Paz (YYYY-MM-DD + H + M) a ISO string UTC.
 * Útil para construir timestamps candidatos al crear schedule_assignments.
 */
export function laPazToUtcISO(
  dateStr: string,
  hour: number,
  minute: number
): string {
  const { startUtc } = laPazDayRange(dateStr);
  const ms = startUtc.getTime() + (hour * 3600 + minute * 60) * 1000;
  return new Date(ms).toISOString();
}

// ------------------------------------------------------------
// Formato
// ------------------------------------------------------------
export function formatLaPazTime(iso: string): string {
  return new Intl.DateTimeFormat("es-BO", {
    timeZone: LA_PAZ_TZ,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(iso));
}

export function formatLaPazDateLong(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  // Construye en UTC evitando corrimiento; sólo importa la fecha civil.
  const date = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return new Intl.DateTimeFormat("es-BO", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(date);
}

// ------------------------------------------------------------
// Posicionamiento en timeline (La Paz)
// ------------------------------------------------------------
function getLaPazHoursMinutes(iso: string): { hour: number; minute: number } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: LA_PAZ_TZ,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date(iso));
  const hour = Number(parts.find((p) => p.type === "hour")?.value ?? "0");
  const minute = Number(parts.find((p) => p.type === "minute")?.value ?? "0");
  // "24:xx" en en-US significa medianoche; normalizar a 0
  return { hour: hour === 24 ? 0 : hour, minute };
}

export function blockTopPx(isoStart: string): number {
  const { hour, minute } = getLaPazHoursMinutes(isoStart);
  return (hour + minute / 60 - BUSINESS_START_HOUR) * HOUR_HEIGHT_PX;
}

export function blockHeightPx(isoStart: string, isoEnd: string): number {
  const ms = new Date(isoEnd).getTime() - new Date(isoStart).getTime();
  return (ms / (1000 * 60 * 60)) * HOUR_HEIGHT_PX;
}

/**
 * Posición relativa del indicador "ahora" en el timeline,
 * o null si está fuera del horario laboral.
 */
export function nowOffsetPx(): number | null {
  const nowIso = new Date().toISOString();
  const { hour, minute } = getLaPazHoursMinutes(nowIso);
  if (hour < BUSINESS_START_HOUR || hour >= BUSINESS_END_HOUR) return null;
  return (hour + minute / 60 - BUSINESS_START_HOUR) * HOUR_HEIGHT_PX;
}
