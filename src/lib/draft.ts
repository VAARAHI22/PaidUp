// The shape of an AI-drafted quote, shared by the server route and the app.
import { GST_RATES, type GstRate } from "./gst";

export type DraftedItem = {
  description: string;
  amount: number; // rupees, before GST
  gst?: GstRate | null; // this item's own GST rate
  gross?: number; // the price as said, when it was said to include GST
};
export type DraftedQuote = {
  clientName: string;
  items: DraftedItem[];
  gstRate: GstRate | null; // null = not mentioned
};

/** Check and clean whatever the AI sent back. Returns null if it's unusable. */
/** "Rajkumar's wedding" -> "Rajkumar": the client is the person, not the event. Business names like "Sharma's Bakery" stay. */
export function clientOnly(name: string): string {
  const events =
    "wedding|marriage|shaadi|shadi|engagement|sangeet|mehendi|mehndi|haldi|reception|birthday|bday|anniversary|party|function|event|celebration|baby shower|housewarming|griha pravesh";
  return name
    .trim()
    .replace(new RegExp(`\\s*(?:['’]s|s['’])?\\s+(?:(?:pre|post)[- ]?)?(?:${events})(?:\\s+(?:${events}))*(?:\\s+(?:event|function|party|ceremony|celebration|planning))?$`, "i"), "")
    // Hindi: "राजकुमार की शादी" -> "राजकुमार"
    .replace(/\s+(?:की|का|के)\s+(?:शादी|सगाई|संगीत|मेहंदी|हल्दी|रिसेप्शन|जन्मदिन|बर्थडे|पार्टी|सालगिरह|फंक्शन|कार्यक्रम)(?:\s+.*)?$/, "")
    .trim();
}

export function cleanDraft(raw: unknown, sourceText = ""): DraftedQuote | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const said = detectGst(sourceText);
  const aiRate = typeof r.gstRate === "number" && (GST_RATES as readonly number[]).includes(r.gstRate) ? (r.gstRate as GstRate) : null;
  const included = said.included ?? r.pricesIncludeGst === true;
  // If GST isn't mentioned at all, don't trust the AI's rate: the app's default (18%) applies.
  const mentionsGst = /gst|जीएसटी|\btax\b/i.test(sourceText);
  const rate = said.rate ?? (included ? (aiRate || 18) : mentionsGst ? aiRate : null) as GstRate | null;
  const inclGross = includedGstAmounts(sourceText);
  // The same price said both "with GST" and "plus GST" (e.g. "20000 with GST ... 20000 plus GST"):
  // match items to the prices in the order they were said.
  const seq = priceGstSequence(sourceText);
  const ambiguous = new Set(
    seq.filter((p) => p.included && seq.some((q) => q.value === p.value && !q.included)).map((p) => p.value)
  );
  const seen = new Map<number, number>();
  const items: DraftedItem[] = Array.isArray(r.items)
    ? r.items
        .map((it) => {
          const o = (it ?? {}) as Record<string, unknown>;
          const description =
            typeof o.description === "string"
              ? o.description
                  .trim()
                  // Drop a repeated price like "(₹25,000)" or "(1 x ₹25,000)"; keep "(12 x ₹1,000)".
                  .replace(/\s*\((?:1\s*x\s*)?₹\s*[\d,]+(?:\.\d+)?\)\s*$/i, "")
                  .replace(/\s*\((?:gst included|incl\.? gst|including gst|plus gst|\+ ?gst|no gst)\)\s*/gi, " ")
                  .replace(/\s+(?:with|including|incl\.?|plus|without)\s+gst\s*$/i, "")
                  .trim()
                  .slice(0, 120)
              : "";
          const rawAmount =
            typeof o.amount === "string" ? Number(o.amount.replace(/[^0-9.]/g, "")) : (o.amount as number);
          let amount = typeof rawAmount === "number" && Number.isFinite(rawAmount) && rawAmount > 0 ? rawAmount : 0;
          // If the price was said to include GST, work back to the price before GST.
          const itemGst =
            typeof o.gst === "number" && (GST_RATES as readonly number[]).includes(o.gst) ? (o.gst as GstRate) : null;
          const r = itemGst ?? rate;
          // Each item can say its price includes GST ("20000 with GST") or not ("2000 plus GST").
          // Read it from the user's words first ("20000 with GST"), then the AI's answer.
          const unit = description.match(/\d+\s*x\s*₹?\s*([\d,]+(?:\.\d+)?)/i);
          const unitPrice = unit ? Number(unit[1].replace(/,/g, "")) : 0;
          const key = Math.round(amount);
          let inOrder: boolean | null = null;
          if (ambiguous.has(key)) {
            const n = seen.get(key) ?? 0;
            seen.set(key, n + 1);
            inOrder = seq.filter((p) => p.value === key)[n]?.included ?? null;
          }
          const saidIncluded =
            inOrder === null && inclGross.some((g) => Math.abs(g - amount) < 1 || (unitPrice > 0 && Math.abs(g - unitPrice) < 1));
          const itemIncluded = inOrder !== null
            ? inOrder
            : saidIncluded
            ? true
            : said.mixed
              ? false // mixed "with GST" / "plus GST": only amounts said "with GST" include it
              : o.gstIncluded === true
              ? true
              : o.gstIncluded === false
                ? false
                : included;
          const gross = itemIncluded && r && amount ? amount : undefined;
          if (gross) amount = amount / (1 + (r as number) / 100);
          return { description, amount: Math.round(amount * 100) / 100, gst: itemGst, gross };
        })
        .filter((it) => it.description || it.amount)
        // GST is added by PaidUp itself; never keep it as a work item (it would be charged twice).
        .filter((it) => !/^\s*(?:[cis]?gst|tax|taxes|gst amount|gst @.*|.*\bgst\s*\(?\d+%\)?)\s*$/i.test(it.description))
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
    clientName: typeof r.clientName === "string" ? clientOnly(r.clientName).slice(0, 80) : "",
    items,
    gstRate: rate,
  };
}

/**
 * Read GST wording straight from what the user said, so GST is always right
 * even if the AI wobbles. Returns what was clearly said, or nulls.
 */
export function detectGst(text: string): { rate: GstRate | null; included: boolean | null; mixed?: boolean } {
  const t = normHindi(text).toLowerCase();
  const no = /(no|without|bina|बिना|बगैर|baghair)\s*(gst|जीएसटी)|(gst|जीएसटी)\s*(nahi|nahin|नहीं|nahin lagega|नहीं लगेगा)/.test(t);
  const included = /(including|incl\.?|inclusive( of)?|with)\s*gst|gst\s*(included|inclusive|ke saath|ke sath|mila ke|milake|sahit|samet)|gst\s*(shamil|shaamil|ke saath mein)|जीएसटी\s*(सहित|समेत|के साथ|मिलाकर|मिला कर|शामिल|जोड़कर|जोडकर)|(gst|जीएसटी)\s*(के साथ|ke saath)/.test(t);
  const plus = /(plus|\+|extra|add)\s*gst|gst\s*(alag|extra|additional|lagega|अलग)|जीएसटी\s*(अलग|लगेगा|ऊपर से|अतिरिक्त|एक्स्ट्रा)|gst\s*(upar se|alag se)|(plus|प्लस|ऊपर से|अतिरिक्त)\s*(gst|जीएसटी)/.test(t);
  const pct = t.match(/(\d{1,2})\s*%\s*(gst|जीएसटी)|(gst|जीएसटी)\s*@?\s*(\d{1,2})\s*%/);
  const stated = pct ? Number(pct[1] ?? pct[4]) : null;
  const rate = stated !== null && (GST_RATES as readonly number[]).includes(stated) ? (stated as GstRate) : null;
  // Mixed ("website plus GST, posts without GST"): GST differs per item, so the AI decides per item.
  if ((no && (plus || included)) || (included && plus)) return { rate: rate ?? 18, included: null, mixed: true };
  if (no) return { rate: 0, included: false };
  if (included) return { rate: rate ?? 18, included: true };
  if (plus) return { rate: rate ?? 18, included: false };
  return { rate, included: null };
}

/**
 * Money amounts written in the text: "₹30,000", "30000", "45k", "1.5 lakh", "20 hazaar".
 * Ignores counts like "5 pages" or "200 photos" and small numbers.
 */
export function moneyAmounts(text: string, includeUnitPrices = false): number[] {
  const t = text.toLowerCase().replace(/(\d),(?=\d)/g, "$1");
  const out: number[] = [];
  const re = /(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)\s*(lakh|lac|l\b|k\b|hazaar|hazar|thousand|हज़ार|हजार|लाख)?(?:\s*(?:rupees|rupaye|rs|रुपये|रुपए|रूपये|रुपया))?(\s*[a-z\u0900-\u097f]+)?/g;
  for (const m of t.matchAll(re)) {
    const n = Number(m[1]);
    const unit = m[2] ?? "";
    const next = (m[3] ?? "").trim();
    if (/^(pages?|photos?|posts?|days?|hours?|hrs?|classes|class|units?|items?|copies|videos?|reels?|months?|weeks?|minutes?|mins?|%|पोस्ट|रील|रील्स|वीडियो|फोटो|पेज|क्लास|दिन|हफ्ते|हफ़्ते|सप्ताह|महीने|महीना|माह)$/.test(next)) continue;
    if (!includeUnitPrices && /^(per|each|har|prati|प्रति|हर)$/.test(next)) continue;
    let v = n;
    if (/lakh|lac|^l$|लाख/.test(unit)) v = n * 100000;
    else if (/k|hazaar|hazar|thousand|हज़ार|हजार/.test(unit)) v = n * 1000;
    if (v >= 500 && v < 100000000) out.push(v);
  }
  return out;
}

/**
 * Things in an AI draft that don't match what the user said, so we can ask again:
 * prices missing although the text states them, or numbers in a description that were never said.
 */
export function draftProblems(raw: unknown, sourceText: string, docLang: "en" | "hi" = "en"): string[] {
  const out: string[] = [];
  const r = (raw ?? {}) as { items?: { description?: unknown; amount?: unknown }[] };
  const items = Array.isArray(r.items) ? r.items : [];
  const said = sourceText.replace(/(\d),(?=\d)/g, "$1");
  const saidNumbers = new Set((said.match(/\d+(?:\.\d+)?/g) ?? []).map(Number));
  const amounts = moneyAmounts(sourceText);
  const zero = items.filter((it) => !(Number(String(it.amount ?? "").replace(/[^0-9.]/g, "")) > 0)).length;
  if (zero > 0 && amounts.length > 0) out.push("missing prices");
  // The client's name should be in English letters for the invoice.
  const client = (raw as { clientName?: unknown })?.clientName;
  if (docLang === "en" && typeof client === "string" && /[\u0900-\u097F]/.test(client)) out.push("client name not in English letters");
  if (docLang === "hi" && typeof client === "string" && client.trim() && !/[\u0900-\u097F]/.test(client)) out.push("client name not in Hindi script");
  // More prices said than items returned (and no "3 x ₹2,000" style items that combine prices).
  const combined = items.some((it) => typeof it.description === "string" && /\d+\s*x\s*₹?\s*\d/i.test(it.description));
  if (!combined && amounts.length > items.length) out.push("missing items");
  // "3 posts every week for 3 weeks" must become 9 (or x4 per month), in English or Hindi.
  {
    const expected = weeklyCount(sourceText);
    if (expected) {
      const calcCounts = items
        .map((it) => (typeof it.description === "string" ? it.description.match(/(\d+)\s*x\s*₹?\s*\d/i) : null))
        .filter(Boolean)
        .map((mm) => Number((mm as RegExpMatchArray)[1]));
      if (calcCounts.length > 0 && !calcCounts.includes(expected)) out.push(`weekly count should be ${expected}`);
    }
  }
  // A "2000 per post" price used as an item's total without a count ("3 x ₹2,000") is a mistake.
  {
    const totals = new Set(amounts.map((v) => Math.round(v)));
    const unitOnly = moneyAmounts(sourceText, true).filter((v) => !totals.has(Math.round(v)));
    for (const it of items) {
      const desc = typeof it.description === "string" ? it.description : "";
      const amt = Math.round(Number(String(it.amount ?? "").replace(/[^0-9.]/g, "")));
      // "(1 x ₹2,000)" doesn't count as applying a quantity.
      const calc = desc.match(/(\d+)\s*x\s*₹?\s*\d/i);
      const appliedCount = calc ? Number(calc[1]) > 1 : false;
      if (unitOnly.some((u) => Math.round(u) === amt) && !appliedCount) {
        out.push(`unit price ${amt} used as a total`);
      }
    }
  }
  // Every price mentioned (including "2000 per post") should belong to some item.
  if (moneyAmounts(sourceText, true).length > items.length) out.push("missing items (unit prices)");
  // A price said once must not be used for two items (e.g. a heading like
  // "Event planning for X's wedding" turned into an extra item with the next price).
  {
    const saidCount = new Map<number, number>();
    for (const v of moneyAmounts(sourceText, true)) saidCount.set(Math.round(v), (saidCount.get(Math.round(v)) ?? 0) + 1);
    const usedCount = new Map<number, number>();
    for (const it of items) {
      const amt = Math.round(Number(String(it.amount ?? "").replace(/[^0-9.]/g, "")));
      if (amt > 0) usedCount.set(amt, (usedCount.get(amt) ?? 0) + 1);
    }
    // Every item needs a name, and its price must be one that was said
    // (or a worked-out "12 x ₹1,500" total).
    for (const it of items) {
      const desc = typeof it.description === "string" ? it.description.trim() : "";
      const amt = Math.round(Number(String(it.amount ?? "").replace(/[^0-9.]/g, "")));
      if (!desc) out.push("item without a name");
      if (amt > 0 && saidCount.size > 0 && !saidCount.has(amt) && !/\d+\s*x\s*₹?\s*\d/i.test(desc)) {
        out.push(`price ${amt} was never said`);
      }
    }
    // The exact same item twice (same description and price) is a repeat.
    const seen = new Set<string>();
    for (const it of items) {
      const k = `${String(it.description ?? "").trim().toLowerCase()}|${Math.round(Number(String(it.amount ?? "").replace(/[^0-9.]/g, "")))}`;
      if (seen.has(k)) out.push("same item listed twice");
      seen.add(k);
    }
    for (const [amt, used] of usedCount) {
      const saidTimes = saidCount.get(amt) ?? 0;
      if (saidTimes > 0 && used > saidTimes) out.push(`price ${amt} used for ${used} items but said ${saidTimes} time(s)`);
    }
  }
  // Check "12 x ₹2,000"-style workings: the count must come from numbers that were said
  // (or their products, e.g. 3 a week x 3 weeks = 9), and the unit price must have been said.
  {
    const implied = [
      // A month only means 4 weeks when work is "every week" / "per week".
      ...(/month|mahine|महीन/i.test(sourceText) && /(every|per|a|each)\s+week|weekly|har\s+hafte|हर\s+हफ्ते|हर\s+सप्ताह|प्रति\s+सप्ताह/i.test(normHindi(sourceText)) ? [4] : []),
      ...(/year|saal|साल/i.test(sourceText) ? [12, 52] : []),
    ];
    const base = [...saidNumbers, ...implied].filter((n) => n > 0 && n < 1000);
    const counts = new Set<number>(base);
    for (const a of base) for (const b of base) {
      counts.add(a * b);
      for (const c of base) counts.add(a * b * c);
    }
    const prices = new Set([...saidNumbers, ...amounts].map((v) => Math.round(v)));
    for (const it of items) {
      const desc = typeof it.description === "string" ? it.description.replace(/(\d),(?=\d)/g, "$1") : "";
      const m = desc.match(/(\d+)\s*x\s*₹?\s*(\d+(?:\.\d+)?)/i);
      if (!m) continue;
      const n = Number(m[1]);
      const p = Number(m[2]);
      const amt = Number(String(it.amount ?? "").replace(/[^0-9.]/g, ""));
      if (!counts.has(n)) out.push(`count ${n} not from the text`);
      if (!prices.has(Math.round(p))) out.push(`price ${p} not from the text`);
      if (amt > 0 && Math.round(n * p) !== Math.round(amt)) out.push(`${n} x ${p} is not ${amt}`);
    }
  }
  // Every amount should be one the user said (unless it's a "3 x ₹4,000" calculation
  // or prices were said to include GST, which changes them).
  const includesGst = (raw as { pricesIncludeGst?: unknown })?.pricesIncludeGst === true;
  if (!includesGst) {
    // Allowed: amounts said, plus counts x prices ("8 classes, 500 per class" = 4000).
    const implied = [
      // A month only means 4 weeks when work is "every week" / "per week".
      ...(/month|mahine|महीन/i.test(sourceText) && /(every|per|a|each)\s+week|weekly|har\s+hafte|हर\s+हफ्ते|हर\s+सप्ताह|प्रति\s+सप्ताह/i.test(normHindi(sourceText)) ? [4] : []),
      ...(/year|saal|साल/i.test(sourceText) ? [12, 52] : []),
    ];
    const nums = [...saidNumbers, ...amounts, ...implied];
    const stated = new Set(amounts.map((v) => Math.round(v)));
    for (const a of nums) for (const b of nums) {
      stated.add(Math.round(a * b));
      for (const c of nums) if (a * b * c < 100000000) stated.add(Math.round(a * b * c));
    }
    for (const it of items) {
      if ((it as { gstIncluded?: unknown }).gstIncluded === true) continue; // price was converted from incl. GST
      const amt = Math.round(Number(String(it.amount ?? "").replace(/[^0-9.]/g, "")));
      const calc = typeof it.description === "string" && /\d+\s*x\s*₹?\s*\d/i.test(it.description);
      if (amt > 0 && !calc && stated.size > 0 && !stated.has(amt)) out.push(`unstated amount ${amt}`);
    }
  }
  for (const it of items) {
    const desc = typeof it.description === "string" ? it.description.replace(/(\d),(?=\d)/g, "$1") : "";
    // Ignore "3 x ₹2000"-style workings; check plain counts like "20 pages".
    const nums = (desc.replace(/\d+\s*x\s*₹?\s*[\d.]+/gi, "").match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
    if (nums.some((n) => !saidNumbers.has(n))) out.push(`changed number in "${desc}"`);
  }
  return out;
}

/**
 * Keep only the corrected number when someone fixes themselves:
 * "2000, sorry, 20000" / "2000 I mean 20000" / "2000 नहीं 20000" -> "20000".
 */
export function applyCorrections(text: string): string {
  const num = String.raw`₹?\s*\d[\d,]*(?:\.\d+)?(?:\s*(?:k|thousand|lakh|lac|हज़ार|हजार|लाख)\b)?(?:\s*(?:rupees|rs\.?|रुपये|रुपए))?`;
  const fix = String.raw`(?:sorry,?\s*(?:i\s+mean|no|not)?|i\s+mean|i\s+meant|correction|actually|not\s+that|matlab|सॉरी|माफ़\s*कीजिए|मतलब|नहीं\s*नहीं|नहीं)`;
  const re = new RegExp(String.raw`(${num})\s*[,.\-–]?\s*${fix}\s*[,.\-–:]?\s*(${num})`, "giu");
  let out = text;
  // Repeat for chains like "2000, sorry, 20000, sorry, 25000".
  for (let i = 0; i < 3; i++) {
    const next = out.replace(re, (m: string, _wrong: string, right: string) => (m.match(/^\s+/)?.[0] ?? "") + right.trim());
    if (next === out) break;
    out = next;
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
  const used = new Set(draft.items.flatMap((it) => [Math.round(it.amount), ...(it.gross ? [Math.round(it.gross)] : [])]));
  const extra = moneyAmounts(sourceText).filter((v) => !used.has(Math.round(v)));
  if (extra.length === 0 || draft.items.length + extra.length > 20) return draft;
  return {
    ...draft,
    items: [...draft.items, ...extra.map((amount) => ({ description: "Other work (please describe)", amount }))],
  };
}

const SMALL_NUMBERS: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
  seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fourty: 40,
  fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
};
const SCALES: Record<string, number> = {
  hundred: 100, thousand: 1000, lakh: 100000, lakhs: 100000, lac: 100000, lacs: 100000,
  crore: 10000000, crores: 10000000, million: 1000000,
};

/**
 * Write spoken numbers as figures, so dictation is always consistent:
 * "ten thousand" -> "10,000", "twenty five thousand rupees" -> "25,000 rupees", "twenty pages" -> "20 pages".
 */
export function wordsToNumbers(text: string): string {
  const word = `(?:${[...Object.keys(SMALL_NUMBERS), ...Object.keys(SCALES)].join("|")})`;
  const run = new RegExp(`\\b${word}(?:(?:[\\s-]+(?:and[\\s-]+)?)${word})*\\b`, "gi");
  return text.replace(run, (match: string, offset: number) => {
    // Leave names alone: a capitalised number word in the middle of a sentence ("Sky Nine Fitness")
    // is part of a name, not an amount.
    const before = text.slice(0, offset).trimEnd();
    const midSentence = before !== "" && !/[.!?:;\n]$/.test(before);
    if (midSentence && /^[A-Z]/.test(match)) return match;
    // A scale word on its own ("1.5 lakh", "20 thousand") is already part of a figure: leave it.
    const words = match.toLowerCase().split(/[\s-]+/);
    if (!words.some((w) => w in SMALL_NUMBERS)) return match;
    let total = 0;
    let current = 0;
    for (const w of words) {
      if (w === "and") continue;
      if (w in SMALL_NUMBERS) current += SMALL_NUMBERS[w];
      else if (w === "hundred") current = (current || 1) * 100;
      else if (w in SCALES) {
        total += (current || 1) * SCALES[w];
        current = 0;
      }
    }
    const value = total + current;
    return value >= 1000 ? value.toLocaleString("en-IN") : String(value);
  });
}

/**
 * Amounts the user said include GST: "20000 with GST", "₹15,000 including GST", "12k incl GST".
 * Amounts followed by "plus GST" are not included.
 */
export function includedGstAmounts(text: string): number[] {
  const t = normHindi(text).replace(/(\d),(?=\d)/g, "$1");
  const out: number[] = [];
  const re = /(\d+(?:\.\d+)?)(\s*(?:k|thousand|hazaar|hazar|lakh|lac)\b)?([^\d]{0,40}?)(?:\b(?:with|including|incl\.?|inclusive of)\s+gst|\bgst\s+(?:included|inclusive|ke\s+saath|ke\s+sath|sahit|shamil|shaamil)|जीएसटी\s*(?:सहित|समेत|शामिल|के\s*साथ|मिलाकर|मिला\s*कर))/gi;
  for (const m of t.matchAll(re)) {
    // "2000 per post with GST" is a price per post including GST; but "plus GST" in between means not included.
    if (/plus|\+|extra|alag|अलग|ऊपर|अतिरिक्त|प्लस/i.test(m[3] ?? "")) continue;
    const v = moneyAmounts(`${m[1]}${m[2] ?? ""}`)[0];
    if (v) out.push(v);
  }
  return out;
}

/** Every price in the order it was said, and whether the words right after it say it includes GST. */
export function priceGstSequence(text: string): { value: number; included: boolean }[] {
  const t = normHindi(text).replace(/(\d),(?=\d)/g, "$1");
  const re = /(\d+(?:\.\d+)?)(\s*(?:k|thousand|hazaar|hazar|lakh|lac)\b)?/gi;
  const matches = [...t.matchAll(re)];
  const out: { value: number; included: boolean }[] = [];
  matches.forEach((m, i) => {
    const v = moneyAmounts(`${m[1]}${m[2] ?? ""}`)[0];
    if (!v) return;
    const end = (m.index ?? 0) + m[0].length;
    const after = t.slice(end, i + 1 < matches.length ? matches[i + 1].index : undefined).slice(0, 60);
    const incl =
      /\b(?:with|including|incl\.?|inclusive of)\s+gst|\bgst\s+(?:included|inclusive|ke\s+saath|ke\s+sath|sahit|shamil|shaamil)|जीएसटी\s*(?:सहित|समेत|शामिल|के\s*साथ|मिलाकर|मिला\s*कर)/i.test(after) &&
      !/plus|\+|extra|alag|अलग|ऊपर|अतिरिक्त|प्लस/i.test(after);
    out.push({ value: Math.round(v), included: incl });
  });
  return out;
}

/** Remove the Hindi nukta (the dot in "फ़") so "हफ़्ते" and "हफ्ते" match the same patterns. */
export function normHindi(text: string): string {
  return text.normalize("NFC").replace(/\u093C/g, "");
}

/**
 * Expected count for weekly work, e.g. "3 posts every week for 3 weeks" = 9,
 * "हर हफ़्ते 2 post 1 महीने" = 8, "har hafte 2 post 1 mahine" = 8. Null if not weekly.
 */
export function weeklyCount(sourceText: string): number | null {
  const t = normHindi(sourceText);
  const month = /month|mahin|महीन/i;
  const en = t.match(/(\d+)\s+[a-z\s]{0,40}?\b(?:every|per|a|each)\s+week\s+for\s+(\d+)\s+(weeks?|months?)/i);
  if (en) return Number(en[1]) * Number(en[2]) * (month.test(en[3]) ? 4 : 1);
  const hi = t.match(/(?:हर|प्रति|प्रत्येक|har|per|prati)\s*(?:हफ्ते|हफ्ता|सप्ताह|hafte|hafta|week|saptah)[^\d]{0,30}?(\d+)\D{0,30}?(\d+)\s*(महीने|महीना|महिने|माह|हफ्ते|सप्ताह|mahine|mahina|months?|hafte|weeks?)/i);
  if (hi) return Number(hi[1]) * Number(hi[2]) * (month.test(hi[3]) ? 4 : 1);
  // Any order: a weekly marker + "N महीने/weeks" + "N posts/reels/videos".
  const weekly = /(?:every|per|a|each)\s+week|weekly|(?:हर|प्रति|प्रत्येक)\s*(?:हफ्ते|हफ्ता|सप्ताह)|(?:har|prati)\s*(?:hafte|hafta|saptah)/i.test(t);
  if (weekly) {
    const dur = t.match(/(\d+)\s*(महीने|महीना|महिने|माह|mahine|mahina|months?|हफ्ते|हफ्तों|सप्ताह|weeks?|hafte)/i);
    const cnt = t.match(/(\d+)\s*(posts?|पोस्ट|reels?|रील्स?|videos?|वीडियो|photos?|फोटो|stories|स्टोरी|blogs?|ब्लॉग)/i);
    if (dur && cnt) return Number(cnt[1]) * Number(dur[1]) * (month.test(dur[2]) ? 4 : 1);
  }
  return null;
}
