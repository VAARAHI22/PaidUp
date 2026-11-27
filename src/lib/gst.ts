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
