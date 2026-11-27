// Saved invoices (on this device) and payment tracking.
import type { InvoiceDraft } from "@/components/app/invoice-step";
import type { GstRate, LineItem } from "./gst";
import type { Tone } from "./reminders";
import { KEYS, daysBetweenIso, load, save } from "./storage";

export type SavedInvoice = {
  id: string;
  invoice: InvoiceDraft;
  items: LineItem[];
  rate: GstRate;
  totalPaise: number;
  createdAt: string; // ISO timestamp
  status: "unpaid" | "paid";
  paidOn?: string; // "YYYY-MM-DD"
  reminders: { at: string; tone: Tone }[];
};

export function loadInvoices(): SavedInvoice[] {
  return load<SavedInvoice[]>(KEYS.invoices, []);
}

function write(list: SavedInvoice[]) {
  save(KEYS.invoices, list);
}

/** Add a new invoice or update an existing one (keeps paid status and reminder history). */
export function upsertInvoice(rec: Omit<SavedInvoice, "status" | "reminders" | "createdAt">) {
  const list = loadInvoices();
  const i = list.findIndex((x) => x.id === rec.id);
  if (i >= 0) list[i] = { ...list[i], ...rec };
  else list.unshift({ ...rec, createdAt: new Date().toISOString(), status: "unpaid", reminders: [] });
  write(list);
}

export function setPaid(id: string, paid: boolean, todayIso: string): SavedInvoice[] {
  const list = loadInvoices().map((x) =>
    x.id === id ? { ...x, status: paid ? ("paid" as const) : ("unpaid" as const), paidOn: paid ? todayIso : undefined } : x
  );
  write(list);
  return list;
}

export function recordReminder(id: string, tone: Tone) {
  const list = loadInvoices().map((x) =>
    x.id === id ? { ...x, reminders: [...x.reminders, { at: new Date().toISOString(), tone }] } : x
  );
  write(list);
}

export type DueState = "paid" | "overdue" | "today" | "soon" | "later" | "none";

/** Where an invoice stands today, with a short label like "Overdue by 3 days". */
export function dueStatus(inv: SavedInvoice, todayIso: string): { state: DueState; label: string; days: number } {
  if (inv.status === "paid") return { state: "paid", label: "Paid", days: 0 };
  const due = inv.invoice.due;
  if (!due) return { state: "none", label: "No due date", days: 0 };
  const d = daysBetweenIso(todayIso, due); // days until due (negative = overdue)
  if (d < 0) return { state: "overdue", label: `Overdue by ${-d} ${d === -1 ? "day" : "days"}`, days: -d };
  if (d === 0) return { state: "today", label: "Due today", days: 0 };
  return { state: d <= 7 ? "soon" : "later", label: `Due in ${d} ${d === 1 ? "day" : "days"}`, days: d };
}
