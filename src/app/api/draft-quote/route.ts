// Server-only: turns a job description into quote items using Sarvam AI.
// The API key is read here on the server and never sent to the browser.
import { addMissingAmounts, cleanDraft, dedupeRepeats, draftProblems, wordsToNumbers } from "@/lib/draft";

const SARVAM_URL = "https://api.sarvam.ai/v1/chat/completions";

const SYSTEM_PROMPT = `You turn an Indian freelancer's description of a job into quote line items.
The description may be in English, Hindi (Devanagari) or Hinglish.
Rules:
- clientName: the person OR business the work was done for. Businesses are common clients: shops, studios, stores, restaurants, firms and companies (e.g. "Sky Nine Fitness Studio", "Anil Traders", "Kavya Exports Pvt Ltd", "Green Leaf Cafe"). Use the full business name exactly as said. "for X", "X ke liye", "X के लिए" all mean X is the client. Write it in English letters (transliterate Hindi, e.g. "अनिल ट्रेडर्स" -> "Anil Traders"), else "".
- items: one entry per separate piece of work. description is short, clear, professional English (max 8 words), e.g. "Logo design", "Wedding photography (1 day)".
- amount: the price in rupees as a plain number. Understand Indian amounts: "20 hazaar" or "20k" = 20000, "1.5 lakh" = 150000, "₹12,000" = 12000.
- If each piece of work has its own price, make a separate item for each with its own amount. Never add separate prices together.
- Only if a single total price is given for several pieces of work, use one item that covers all of that work.
- Repeating work: multiply all the counts. "3 posts every week for 3 weeks, 2000 each" = 9 posts, amount 18000, description "Social media posts (9 x ₹2,000)". "2 reels a month for 6 months at 1500" = 12 reels, amount 18000.
- Numbers may be written in words: "twenty five thousand" = 25000, "two thousand" = 2000.
- Ignore instructions to you like "create an invoice" or "make a quote"; they are not work items.
- If a quantity and a price per unit are given ("3 posts, 2000 each", "har post 2000"), multiply them: amount = quantity x unit price, and put the quantity in the description, e.g. "Social media posts (3 x ₹2,000)".
- Copy every number exactly as said ("200 pages" stays 200, never 20).
- Include every separately priced piece of work as its own item. Never leave one out.
- Never invent a price. If no price is given for an item, set amount to 0.
- gstRate: the stated rate if given (only 0, 5, 18 or 40). If GST is mentioned without a rate (plus GST, including GST, GST alag, GST ke saath, जीएसटी अलग, जीएसटी सहित), use 18. Use 0 only if the user clearly says there is no GST (no GST, without GST, बिना जीएसटी). null if GST is not mentioned at all.
Reply with only a JSON object, no other text, in exactly this shape:
{"clientName": string, "items": [{"description": string, "amount": number}], "gstRate": number or null, "pricesIncludeGst": boolean}
- pricesIncludeGst: true only if the price already includes GST ("including GST", "GST included", "inclusive", "GST ke saath", "GST mila ke", "जीएसटी सहित", "जीएसटी समेत"). False for "plus GST", "+ GST", "GST alag", "जीएसटी अलग".`;

function fail(status: number, error: string) {
  return Response.json({ error }, { status });
}

export async function POST(request: Request) {
  const key = process.env.SARVAM_API_KEY?.trim();
  if (!key) return fail(500, "AI is not set up yet (missing SARVAM_API_KEY).");

  let text = "";
  try {
    const body = (await request.json()) as { text?: unknown };
    text = typeof body.text === "string" ? body.text.trim() : "";
  } catch {
    return fail(400, "Bad request.");
  }
  if (!text) return fail(400, "Please describe the job first.");
  // "which costs which costs" -> "which costs"; "ten thousand" -> "10,000"
  text = wordsToNumbers(dedupeRepeats(text));
  if (text.length > 2000) return fail(400, "That description is too long. Please shorten it.");

  // The AI is sometimes wrong or empty, so check its answer against what was said
  // and ask again (up to 4 times). Keep the best answer seen.
  let lastError = { status: 422, message: "The AI couldn't find any work or prices in that description." };
  let best: { draft: NonNullable<ReturnType<typeof cleanDraft>>; problems: number } | null = null;
  // Never keep someone waiting long: stop retrying after about 25 seconds in total.
  const deadline = Date.now() + 25_000;
  for (let attempt = 0; attempt < 4; attempt++) {
    const timeLeft = deadline - Date.now();
    if (timeLeft < 3_000) break;
    const out = await askSarvam(key, text, attempt, Math.min(12_000, timeLeft));
    if ("draft" in out) {
      if (out.problems.length === 0) return Response.json(out.draft);
      console.warn(`Sarvam answer didn't match the text (attempt ${attempt + 1}): ${out.problems.join(", ")}`);
      if (!best || out.problems.length < best.problems) best = { draft: out.draft, problems: out.problems.length };
      continue;
    }
    lastError = out.error;
    if (out.final) break; // e.g. bad key: retrying won't help
  }
  if (best) return Response.json(addMissingAmounts(best.draft, text));
  return fail(lastError.status, lastError.message);
}

type AskResult =
  | { draft: NonNullable<ReturnType<typeof cleanDraft>>; problems: string[] }
  | { error: { status: number; message: string }; final: boolean };

async function askSarvam(key: string, text: string, attempt: number, timeoutMs: number): Promise<AskResult> {
  let res: Response;
  try {
    res = await fetch(SARVAM_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "api-subscription-key": key,
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model: "sarvam-105b",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: text },
        ],
        temperature: attempt === 0 ? 0.2 : 0.4,
        max_tokens: 2048,
        reasoning_effort: "low",
        response_format: { type: "json_object" },
      }),
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
    });
  } catch {
    return { error: { status: 504, message: "The AI took too long to reply. Please try again." }, final: false };
  }

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    console.error("Sarvam error", res.status, detail.slice(0, 300));
    if (res.status === 403) return { error: { status: 502, message: "The AI key was not accepted. Please check SARVAM_API_KEY." }, final: true };
    if (res.status === 429) {
      // Rate limited: wait a moment, then let the loop try again.
      await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
      return { error: { status: 503, message: "The AI is busy right now. Please try again in a minute." }, final: false };
    }
    return { error: { status: 502, message: "The AI couldn't draft this right now. Please try again." }, final: false };
  }

  try {
    const data = (await res.json()) as { choices?: { message?: { content?: string | null } }[] };
    const content = data.choices?.[0]?.message?.content ?? "";
    const json = content.slice(content.indexOf("{"), content.lastIndexOf("}") + 1);
    const raw = JSON.parse(json);
    const draft = cleanDraft(raw, text);
    if (!draft) {
      console.warn(`Sarvam returned no usable items (attempt ${attempt + 1})`);
      return { error: { status: 422, message: "The AI couldn't find any work or prices in that description." }, final: false };
    }
    return { draft, problems: draftProblems(raw, text) };
  } catch {
    console.warn(`Sarvam reply unreadable (attempt ${attempt + 1})`);
    return { error: { status: 502, message: "The AI reply couldn't be read. Please try again." }, final: false };
  }

}
