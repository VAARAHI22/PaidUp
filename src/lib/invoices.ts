// Saved invoices (on this device) and payment tracking.
import type { InvoiceDraft } from "@/components/app/invoice-step";
import type { GstRate, LineItem } from "./gst";
import type { Tone } from "./reminders";
import { KEYS, daysBetweenIso, load, save } from "./storage";

export type PaymentMethod = "UPI" | "Bank" | "Cash" | "Other";
export type Payment = { id: string; amountPaise: number; date: string; method?: PaymentMethod };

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
  payments?: Payment[];
};

/** Money received so far (older records marked paid without payments count as fully paid). */
export function paidOf(inv: SavedInvoice): number {
  if (!inv.payments?.length) return inv.status === "paid" ? inv.totalPaise : 0;
  return inv.payments.reduce((s, p) => s + p.amountPaise, 0);
}

/** What the client still owes. */
export function balanceOf(inv: SavedInvoice): number {
  return Math.max(0, inv.totalPaise - paidOf(inv));
}

/** Keep status and paid date in step with the payments. */
function settle(inv: SavedInvoice): SavedInvoice {
  const payments = inv.payments ?? [];
  const paid = payments.reduce((s, p) => s + p.amountPaise, 0);
  const done = payments.length > 0 && paid >= inv.totalPaise;
  const last = [...payments].sort((a, b) => a.date.localeCompare(b.date)).pop();
  return { ...inv, status: done ? "paid" : "unpaid", paidOn: done ? last?.date : undefined };
}

let pid = 0;
export function addPayment(id: string, amountPaise: number, date: string, method?: PaymentMethod): SavedInvoice[] {
  const list = loadInvoices().map((x) =>
    x.id === id
      ? settle({ ...x, payments: [...(x.payments ?? []), { id: `pay-${Date.now()}-${pid++}`, amountPaise, date, method }] })
      : x
  );
  write(list);
  return list;
}

export function removePayment(id: string, paymentId: string): SavedInvoice[] {
  const list = loadInvoices().map((x) =>
    x.id === id ? settle({ ...x, payments: (x.payments ?? []).filter((p) => p.id !== paymentId) }) : x
  );
  write(list);
  return list;
}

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
  if (i >= 0) list[i] = list[i].payments?.length ? settle({ ...list[i], ...rec }) : { ...list[i], ...rec };
  else list.unshift({ ...rec, createdAt: new Date().toISOString(), status: "unpaid", reminders: [] });
  write(list);
}

/** Mark fully paid (records the remaining balance as one payment) or back to unpaid (clears payments). */
export function setPaid(id: string, paid: boolean, todayIso: string): SavedInvoice[] {
  const list = loadInvoices().map((x) => {
    if (x.id !== id) return x;
    if (!paid) return { ...x, payments: [], status: "unpaid" as const, paidOn: undefined };
    const rest = balanceOf(x);
    const payments = [...(x.payments ?? [])];
    if (rest > 0) payments.push({ id: `pay-${Date.now()}-${pid++}`, amountPaise: rest, date: todayIso });
    return settle({ ...x, payments });
  });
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
  if (inv.status === "paid" || balanceOf(inv) === 0) return { state: "paid", label: "Paid", days: 0 };
  const due = inv.invoice.due;
  if (!due) return { state: "none", label: "No due date", days: 0 };
  const d = daysBetweenIso(todayIso, due); // days until due (negative = overdue)
  if (d < 0) return { state: "overdue", label: `Overdue by ${-d} ${d === -1 ? "day" : "days"}`, days: -d };
  if (d === 0) return { state: "today", label: "Due today", days: 0 };
  return { state: d <= 7 ? "soon" : "later", label: `Due in ${d} ${d === 1 ? "day" : "days"}`, days: d };
}
