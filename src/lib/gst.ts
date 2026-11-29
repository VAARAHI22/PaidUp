// GST maths for PaidUp quotes and invoices.
// All money is handled in paise (whole numbers) to avoid rounding errors.

/** GST rates offered (GST 2.0 slabs). 0 means no GST is charged. */
export const GST_RATES = [0, 5, 18, 40] as const;
export type GstRate = (typeof GST_RATES)[number];

export type LineItem = {
  id: string;
  description: string;
  amount: string;
  rate?: GstRate | null; // this item's own GST rate; missing/null = use the quote's rate
  gross?: number; // price as said "including GST" (shown as a note; amount is the price before GST)
};

/** Short note for an item whose GST differs from the quote ("No GST", "5% GST"), else "". */
export function gstNote(item: LineItem, quoteRate: GstRate): string {
  if (item.rate === undefined || item.rate === null || item.rate === quoteRate) return "";
  return item.rate === 0 ? "No GST" : `${item.rate}% GST`;
}

/** The GST rate that applies to one item. */
export function itemRate(item: LineItem, quoteRate: GstRate): GstRate {
  return item.rate ?? quoteRate;
}

export type TaxLine = { label: string; paise: number };

export type QuoteTotals = {
  subtotal: number; // paise
  taxes: TaxLine[];
  roundOff: number; // paise added (+) or removed (-) to reach whole rupees
  total: number; // paise, always whole rupees
};

/** Turn what the user typed ("12,000" or "12000.50") into paise. */
export function toPaise(amount: string): number {
  const n = Number(amount.replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
}

/**
 * Same state as you: CGST + SGST (half the rate each).
 * Different state: IGST (full rate).
 */
export function calculateTotals(items: LineItem[], rate: GstRate, sameState: boolean): QuoteTotals {
  const subtotal = items.reduce((sum, i) => sum + toPaise(i.amount), 0);

  // Group the taxable value by GST rate (items can have their own rate).
  const byRate = new Map<GstRate, number>();
  for (const it of items) {
    const r = itemRate(it, rate);
    byRate.set(r, (byRate.get(r) ?? 0) + toPaise(it.amount));
  }
  const taxedRates = [...byRate.keys()].filter((r) => r > 0).sort((a, b) => a - b);
  // Only say "on ₹X" when rates differ, e.g. some items have no GST.
  const mixed = byRate.size > 1;

  const taxes: TaxLine[] = [];
  for (const r of taxedRates) {
    const base = byRate.get(r) ?? 0;
    const on = mixed ? ` on ${formatINR(base)}` : "";
    if (sameState) {
      const half = Math.round((base * r) / 200);
      taxes.push({ label: `CGST ${r / 2}%${on}`, paise: half });
      taxes.push({ label: `SGST ${r / 2}%${on}`, paise: half });
    } else {
      taxes.push({ label: `IGST ${r}%${on}`, paise: Math.round((base * r) / 100) });
    }
  }
  // Indian invoices round the final amount to the nearest rupee and show the difference.
  const exact = subtotal + taxes.reduce((s, t) => s + t.paise, 0);
  const total = Math.round(exact / 100) * 100;
  return { subtotal, taxes, roundOff: total - exact, total };
}

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

/** 2360000 paise -> "₹23,600" */
export function formatINR(paise: number): string {
  return inr.format(paise / 100);
}

/** -27 paise -> "−₹0.27", 40 -> "+₹0.40" */
export function formatRoundOff(paise: number): string {
  return `${paise < 0 ? "\u2212" : "+"}${inr.format(Math.abs(paise) / 100)}`;
}
