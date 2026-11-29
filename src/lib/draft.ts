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
          const rawAmount =
            typeof o.amount === "string" ? Number(o.amount.replace(/[^0-9.]/g, "")) : (o.amount as number);
          let amount = typeof rawAmount === "number" && Number.isFinite(rawAmount) && rawAmount > 0 ? rawAmount : 0;
          // If the price was said to include GST, work back to the price before GST.
          if (included && rate && amount) amount = amount / (1 + rate / 100);
          return { description, amount: Math.round(amount * 100) / 100 };
        })
        .filter((it) => it.description || it.amount)
        .slice(0, 20)
    : [];
  // Safety net: some prices missing, but the text states exactly one amount per item
  // -> fill the missing ones from the text, in the order they were said.
  if (items.some((it) => it.amount === 0)) {
    const found = moneyAmounts(sourceText);
    if (found.length === items.length) {
      items.forEach((it, idx) => {
        if (it.amount === 0) {
          const amt = included && rate ? found[idx] / (1 + rate / 100) : found[idx];
          items[idx] = { ...it, amount: Math.round(amt * 100) / 100 };
        }
      });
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

/**
 * Things in an AI draft that don't match what the user said, so we can ask again:
 * prices missing although the text states them, or numbers in a description that were never said.
 */
export function draftProblems(raw: unknown, sourceText: string): string[] {
  const out: string[] = [];
  const r = (raw ?? {}) as { items?: { description?: unknown; amount?: unknown }[] };
  const items = Array.isArray(r.items) ? r.items : [];
  const said = sourceText.replace(/(\d),(?=\d)/g, "$1");
  const saidNumbers = new Set((said.match(/\d+(?:\.\d+)?/g) ?? []).map(Number));
  const amounts = moneyAmounts(sourceText);
  const zero = items.filter((it) => !(Number(String(it.amount ?? "").replace(/[^0-9.]/g, "")) > 0)).length;
  if (zero > 0 && amounts.length > 0) out.push("missing prices");
  // More prices said than items returned (and no "3 x ₹2,000" style items that combine prices).
  const combined = items.some((it) => typeof it.description === "string" && /\d+\s*x\s*₹?\s*\d/i.test(it.description));
  if (!combined && amounts.length > items.length) out.push("missing items");
  for (const it of items) {
    const desc = typeof it.description === "string" ? it.description.replace(/(\d),(?=\d)/g, "$1") : "";
    // Ignore "3 x ₹2000"-style workings; check plain counts like "20 pages".
    const nums = (desc.replace(/\d+\s*x\s*₹?\s*[\d.]+/gi, "").match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
    if (nums.some((n) => !saidNumbers.has(n))) out.push(`changed number in "${desc}"`);
  }
  return out;
}

/**
 * Remove words or short phrases accidentally said twice in a row:
 * "which costs which costs around" -> "which costs around".
 */
export function dedupeRepeats(text: string): string {
  const words = text.trim().split(/\s+/);
  const norm = (w: string) => w.toLowerCase().replace(/[^\p{L}\p{N}₹]/gu, "");
  let changed = true;
  while (changed) {
    changed = false;
    for (let n = 4; n >= 1 && !changed; n--) {
      for (let i = 0; i + 2 * n <= words.length; i++) {
        const a = words.slice(i, i + n).map(norm);
        const b = words.slice(i + n, i + 2 * n).map(norm);
        if (a.every((w, k) => w !== "" && w === b[k])) {
          words.splice(i + n, n);
          changed = true;
          break;
        }
      }
    }
  }
  return words.join(" ");
}

/**
 * Last resort after retries: any clearly stated price that no item uses is added as its own
 * item, so no amount is ever silently lost. The user can rename it on the review screen.
 */
export function addMissingAmounts(draft: DraftedQuote, sourceText: string): DraftedQuote {
  if (draft.items.some((it) => /\d+\s*x\s*₹?\s*\d/i.test(it.description))) return draft;
  const used = new Set(draft.items.map((it) => Math.round(it.amount)));
  const extra = moneyAmounts(sourceText).filter((v) => !used.has(Math.round(v)));
  if (extra.length === 0 || draft.items.length + extra.length > 20) return draft;
  return {
    ...draft,
    items: [...draft.items, ...extra.map((amount) => ({ description: "Other work (please describe)", amount }))],
  };
}
