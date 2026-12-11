/**
 * Pure business helpers shared by the UI and the unit tests.
 * Keep this module free of React, DOM and Supabase imports.
 */

export type MovementDirection = "in" | "out" | "adjustment" | "other";
export type StockHealth = "out" | "low" | "healthy";

export interface DocumentLineInput {
  quantity?: number | string | null;
  unit_price?: number | string | null;
  discount?: number | string | null;
}

export interface DocumentTotals {
  gross: number;
  lineDiscount: number;
  net: number;
  invoiceDiscount: number;
  total: number;
}

const CLOSED_REQUEST_STATUSES = [
  "issued",
  "completed",
  "cancelled",
  "canceled",
  "rejected",
  "closed",
  "processed",
  "fulfilled",
  "delivered",
];

const CLOSED_REPAIR_STATUSES = [
  "returned",
  "completed",
  "closed",
  "cancelled",
  "canceled",
  "received",
  "scrapped",
  "rejected",
];

export function safeNumber(value: unknown, fallback = 0): number {
  const parsed = typeof value === "number" ? value : Number.parseFloat(String(value ?? ""));
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function positiveNumber(value: unknown, fallback = 0): number {
  return Math.max(0, safeNumber(value, fallback));
}

/** Classify a stored stock movement type for charts and labels. */
export function classifyMovement(type: unknown): MovementDirection {
  const value = String(type ?? "").trim().toLowerCase();
  if (!value) return "other";
  if (value.endsWith("_out") || value === "out" || value.includes("issue") || value.includes("sortie")) return "out";
  if (value.endsWith("_in") || value === "in" || value === "opening" || value.includes("receipt") || value.includes("entrée") || value.includes("entree") || value.includes("reception") || value.includes("réception")) return "in";
  if (value.includes("adjust") || value.includes("ajust")) return "adjustment";
  return "other";
}

/** Effective alert threshold for a spare part / product. */
export function resolveStockThreshold(input: {
  safetyStock?: number | string | null;
  reorderPoint?: number | string | null;
  minStock?: number | string | null;
}): number {
  return Math.max(positiveNumber(input.safetyStock), positiveNumber(input.reorderPoint), positiveNumber(input.minStock));
}

export function stockStatus(quantity: number | string | null | undefined, threshold: number): StockHealth {
  const qty = safeNumber(quantity);
  if (qty <= 0) return "out";
  if (threshold > 0 && qty <= threshold) return "low";
  return "healthy";
}

export function isOpenStatus(status: unknown, kind: "request" | "repair" = "request"): boolean {
  const value = String(status ?? "").trim().toLowerCase();
  const closed = kind === "repair" ? CLOSED_REPAIR_STATUSES : CLOSED_REQUEST_STATUSES;
  return !closed.includes(value);
}

export function percentage(part: number, total: number): number {
  if (!Number.isFinite(part) || !Number.isFinite(total) || total <= 0) return 0;
  return Math.min(100, Math.max(0, (part / total) * 100));
}

/** Totals for purchase / sale documents. Never returns negative amounts. */
export function computeDocumentTotals(lines: DocumentLineInput[], invoiceDiscount: number | string | null = 0): DocumentTotals {
  let gross = 0;
  let lineDiscount = 0;
  for (const line of lines || []) {
    const quantity = positiveNumber(line?.quantity);
    const unitPrice = positiveNumber(line?.unit_price);
    gross += quantity * unitPrice;
    lineDiscount += positiveNumber(line?.discount);
  }
  const net = Math.max(0, gross - lineDiscount);
  const discount = positiveNumber(invoiceDiscount);
  return {
    gross,
    lineDiscount,
    net,
    invoiceDiscount: discount,
    total: Math.max(0, net - discount),
  };
}

export function startOfLocalDay(value: Date | string = new Date()): Date {
  const date = value instanceof Date ? new Date(value) : new Date(value);
  if (Number.isNaN(date.getTime())) return new Date(NaN);
  date.setHours(0, 0, 0, 0);
  return date;
}

export function localDateKey(value: Date | string): string {
  const date = value instanceof Date ? new Date(value) : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/** First day included in a rolling period ending today (period includes today). */
export function periodStart(periodDays: number, now: Date = new Date()): Date {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - (Math.max(1, Math.floor(periodDays)) - 1));
  return start;
}

export interface DailyMovementTotals {
  key: string;
  incoming: number;
  outgoing: number;
}

/** Bucket movements by local day, oldest first, with inbound/outbound quantities. */
export function dailyMovementTotals(
  movements: Array<{ occurred_at?: string | null; quantity?: number | string | null; movement_type?: string | null }>,
  periodDays: number,
  now: Date = new Date(),
): DailyMovementTotals[] {
  const days = Math.max(1, Math.floor(periodDays));
  const buckets = new Map<string, DailyMovementTotals>();
  for (let index = 0; index < days; index += 1) {
    const date = new Date(now);
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - (days - 1 - index));
    const key = localDateKey(date);
    buckets.set(key, { key, incoming: 0, outgoing: 0 });
  }
  for (const movement of movements || []) {
    const key = localDateKey(movement?.occurred_at ?? "");
    const bucket = buckets.get(key);
    if (!bucket) continue;
    const quantity = Math.abs(safeNumber(movement?.quantity));
    const direction = classifyMovement(movement?.movement_type);
    if (direction === "in") bucket.incoming += quantity;
    if (direction === "out") bucket.outgoing += quantity;
  }
  return Array.from(buckets.values());
}

/** Human label for a movement type, localized through supplied labels. */
export function movementLabel(type: unknown, labels: { in: string; out: string; adjust: string; other: string }): string {
  const direction = classifyMovement(type);
  if (direction === "in") return labels.in;
  if (direction === "out") return labels.out;
  if (direction === "adjustment") return labels.adjust;
  return labels.other;
}
