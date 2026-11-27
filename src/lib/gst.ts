// GST maths for PaidUp quotes and invoices.
// All money is handled in paise (whole numbers) to avoid rounding errors.

/** GST rates offered (GST 2.0 slabs). 0 means no GST is charged. */
export const GST_RATES = [0, 5, 18, 40] as const;
export type GstRate = (typeof GST_RATES)[number];

export type LineItem = { id: string; description: string; amount: string };

export type TaxLine = { label: string; paise: number };

export type QuoteTotals = {
  subtotal: number; // paise
  taxes: TaxLine[];
  total: number; // paise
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
  const taxes: TaxLine[] = [];
  if (rate > 0) {
    if (sameState) {
      const half = Math.round((subtotal * rate) / 200);
      taxes.push({ label: `CGST ${rate / 2}%`, paise: half });
      taxes.push({ label: `SGST ${rate / 2}%`, paise: half });
    } else {
      taxes.push({ label: `IGST ${rate}%`, paise: Math.round((subtotal * rate) / 100) });
    }
  }
  const total = subtotal + taxes.reduce((s, t) => s + t.paise, 0);
  return { subtotal, taxes, total };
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
