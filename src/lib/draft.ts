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
  // Safety net: one item with no price, but the text clearly mentions one amount -> use it.
  if (items.length === 1 && items[0].amount === 0) {
    const found = moneyAmounts(sourceText);
    if (found.length === 1) {
      const amt = included && rate ? found[0] / (1 + rate / 100) : found[0];
      items[0] = { ...items[0], amount: Math.round(amt * 100) / 100 };
    }
  }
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

/**
 * Money amounts written in the text: "₹30,000", "30000", "45k", "1.5 lakh", "20 hazaar".
 * Ignores counts like "5 pages" or "200 photos" and small numbers.
 */
export function moneyAmounts(text: string): number[] {
  const t = text.toLowerCase().replace(/(\d),(?=\d)/g, "$1");
  const out = new Set<number>();
  const re = /(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)\s*(lakh|lac|l\b|k\b|hazaar|hazar|thousand|हज़ार|हजार|लाख)?(\s*[a-z\u0900-\u097f]+)?/g;
  for (const m of t.matchAll(re)) {
    const n = Number(m[1]);
    const unit = m[2] ?? "";
    const next = (m[3] ?? "").trim();
    if (/^(pages?|photos?|posts?|days?|hours?|hrs?|classes|class|units?|items?|copies|videos?|reels?|months?|weeks?|minutes?|mins?|%|per|each|har)$/.test(next)) continue;
    let v = n;
    if (/lakh|lac|^l$|लाख/.test(unit)) v = n * 100000;
    else if (/k|hazaar|hazar|thousand|हज़ार|हजार/.test(unit)) v = n * 1000;
    if (v >= 500 && v < 100000000) out.add(v);
  }
  return [...out];
}
