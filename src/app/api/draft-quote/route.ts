// Server-only: turns a job description into quote items using Sarvam AI.
// The API key is read here on the server and never sent to the browser.
import { cleanDraft } from "@/lib/draft";

const SARVAM_URL = "https://api.sarvam.ai/v1/chat/completions";

const SYSTEM_PROMPT = `You turn an Indian freelancer's description of a job into quote line items.
The description may be in English, Hindi (Devanagari) or Hinglish.
Rules:
- clientName: the person or business the work was done for. "for X", "X ke liye", "X के लिए" all mean X is the client. Write it in English letters (transliterate Hindi, e.g. "अनिल ट्रेडर्स" -> "Anil Traders"), else "".
- items: one entry per separate piece of work. description is short, clear, professional English (max 8 words), e.g. "Logo design", "Wedding photography (1 day)".
- amount: the price in rupees as a plain number. Understand Indian amounts: "20 hazaar" or "20k" = 20000, "1.5 lakh" = 150000, "₹12,000" = 12000.
- If each piece of work has its own price, make a separate item for each with its own amount. Never add separate prices together.
- Only if a single total price is given for several pieces of work, use one item that covers all of that work.
- If a quantity and a price per unit are given ("3 posts, 2000 each", "har post 2000"), multiply them: amount = quantity x unit price, and put the quantity in the description, e.g. "Social media posts (3 x ₹2,000)".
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
  if (text.length > 2000) return fail(400, "That description is too long. Please shorten it.");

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
        temperature: 0.2,
        max_tokens: 2048,
        reasoning_effort: "low",
        response_format: { type: "json_object" },
      }),
      signal: AbortSignal.timeout(45_000),
      cache: "no-store",
    });
  } catch {
    return fail(504, "The AI took too long to reply. Please try again.");
  }

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    console.error("Sarvam error", res.status, detail.slice(0, 300));
    if (res.status === 403) return fail(502, "The AI key was not accepted. Please check SARVAM_API_KEY.");
    if (res.status === 429) return fail(503, "The AI is busy right now. Please try again in a minute.");
    return fail(502, "The AI couldn't draft this right now. Please try again.");
  }

  try {
    const data = (await res.json()) as { choices?: { message?: { content?: string | null } }[] };
    const content = data.choices?.[0]?.message?.content ?? "";
    const json = content.slice(content.indexOf("{"), content.lastIndexOf("}") + 1);
    const draft = cleanDraft(JSON.parse(json), text);
    if (!draft) return fail(422, "The AI couldn't find any work or prices in that description.");
    return Response.json(draft);
  } catch {
    return fail(502, "The AI reply couldn't be read. Please try again.");
  }
}
