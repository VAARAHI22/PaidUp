// Small helpers for saving things on this device (browser storage).
// Reads and writes never throw: private browsing can block storage.

export function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or blocked: the app still works, it just won't remember.
  }
}

export const KEYS = {
  business: "paidup-business",
  payment: "paidup-payment",
  clients: "paidup-clients",
  invoiceSeq: "paidup-invoice-seq",
  invoices: "paidup-invoices",
} as const;

/** "2026-11-28" for a local date. */
export function isoDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Add days to "2026-11-28". */
export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + days);
  return isoDate(d);
}

/** "2026-11-28" -> "28 Nov 2026" */
export function displayDate(iso: string): string {
  if (!iso) return "";
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

/** Whole days from a to b ("YYYY-MM-DD"); positive if b is later. */
export function daysBetweenIso(aIso: string, bIso: string): number {
  return Math.round((new Date(`${bIso}T00:00:00`).getTime() - new Date(`${aIso}T00:00:00`).getTime()) / 86_400_000);
}
