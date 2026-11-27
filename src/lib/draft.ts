// The shape of an AI-drafted quote, shared by the server route and the app.
import { GST_RATES, type GstRate } from "./gst";

export type DraftedItem = { description: string; amount: number }; // amount in rupees, before GST
export type DraftedQuote = {
  clientName: string;
  items: DraftedItem[];
  gstRate: GstRate | null; // null = not mentioned
};

/** Check and clean whatever the AI sent back. Returns null if it's unusable. */
export function cleanDraft(raw: unknown, sourceText = ""): DraftedQuote | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const said = detectGst(sourceText);
  const aiRate = typeof r.gstRate === "number" && (GST_RATES as readonly number[]).includes(r.gstRate) ? (r.gstRate as GstRate) : null;
  const included = said.included ?? r.pricesIncludeGst === true;
  const rate = said.rate ?? (included ? (aiRate || 18) : aiRate) as GstRate | null;
  const items: DraftedItem[] = Array.isArray(r.items)
    ? r.items
        .map((it) => {
          const o = (it ?? {}) as Record<string, unknown>;
          const description = typeof o.description === "string" ? o.description.trim().slice(0, 120) : "";
          let amount = typeof o.amount === "number" && Number.isFinite(o.amount) && o.amount > 0 ? o.amount : 0;
          // If the price was said to include GST, work back to the price before GST.
          if (included && rate && amount) amount = amount / (1 + rate / 100);
          return { description, amount: Math.round(amount * 100) / 100 };
        })
        .filter((it) => it.description || it.amount)
        .slice(0, 20)
    : [];
  if (items.length === 0) return null;
  return {
    clientName: typeof r.clientName === "string" ? r.clientName.trim().slice(0, 80) : "",
    items,
    gstRate: rate,
  };
}

/**
 * Read GST wording straight from what the user said, so GST is always right
 * even if the AI wobbles. Returns what was clearly said, or nulls.
 */
export function detectGst(text: string): { rate: GstRate | null; included: boolean | null } {
  const t = text.toLowerCase();
  const no = /(no|without|bina|बिना)\s*(gst|जीएसटी)|(gst|जीएसटी)\s*(nahi|nahin|नहीं)/.test(t);
  const included = /(including|incl\.?|inclusive( of)?)\s*gst|gst\s*(included|inclusive|ke saath|ke sath|mila ke|milake|sahit|samet)|जीएसटी\s*(सहित|समेत|के साथ|मिलाकर)/.test(t);
  const plus = /(plus|\+|extra|add)\s*gst|gst\s*(alag|extra|additional|lagega|अलग)|जीएसटी\s*(अलग|लगेगा)|plus\s*जीएसटी/.test(t);
  const pct = t.match(/(\d{1,2})\s*%\s*(gst|जीएसटी)|(gst|जीएसटी)\s*@?\s*(\d{1,2})\s*%/);
  const stated = pct ? Number(pct[1] ?? pct[4]) : null;
  const rate = stated !== null && (GST_RATES as readonly number[]).includes(stated) ? (stated as GstRate) : null;
  if (no) return { rate: 0, included: false };
  if (included) return { rate: rate ?? 18, included: true };
  if (plus) return { rate: rate ?? 18, included: false };
  return { rate, included: null };
}
