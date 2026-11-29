// Server-only: turns a job description into quote items using Sarvam AI.
// The API key is read here on the server and never sent to the browser.
import { askClaude } from "@/lib/claude-backup";
import { SYSTEM_PROMPT } from "@/lib/draft-prompt";
import { addMissingAmounts, cleanDraft, dedupeRepeats, draftProblems, wordsToNumbers } from "@/lib/draft";

const SARVAM_URL = "https://api.sarvam.ai/v1/chat/completions";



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

  // The AI is sometimes wrong, slow or empty, so check every answer against what was said.
  // Sarvam goes first; if it's slow, busy or wrong, Claude (backup) takes over when a key is set.
  type Draft = NonNullable<ReturnType<typeof cleanDraft>>;
  type Engine = "sarvam" | "claude";
  let lastError = { status: 422, message: "The AI couldn't find any work or prices in that description." };
  let best: { draft: Draft; problems: number; engine: Engine } | null = null;
  const keep = (draft: Draft, problems: number, engine: Engine) => {
    // Fewer problems wins; on a tie prefer Claude (more reliable at arithmetic).
    if (!best || problems < best.problems || (problems === best.problems && engine === "claude")) {
      best = { draft, problems, engine };
    }
  };

  const hasBackup = Boolean(process.env.ANTHROPIC_API_KEY?.trim());
  // Testing only (never on the live site): "?force=backup" skips Sarvam to check the backup works.
  const forceBackup =
    process.env.NODE_ENV !== "production" && new URL(request.url).searchParams.get("force") === "backup";
  // Never keep someone waiting long: about 25 seconds in total.
  const deadline = Date.now() + 25_000;
  // With a backup, give Sarvam ~14s (2 tries) and leave time for Claude.
  const sarvamEnd = hasBackup ? Date.now() + 14_000 : deadline;
  for (let attempt = 0; attempt < (forceBackup ? 0 : hasBackup ? 2 : 4); attempt++) {
    const timeLeft = sarvamEnd - Date.now();
    if (timeLeft < 3_000) break;
    const out = await askSarvam(key, text, attempt, Math.min(12_000, timeLeft));
    if ("draft" in out) {
      if (out.problems.length === 0) return Response.json({ ...out.draft, engine: "sarvam" });
      console.warn(`Sarvam answer didn't match the text (attempt ${attempt + 1}): ${out.problems.join(", ")}`);
      keep(out.draft, out.problems.length, "sarvam");
      continue;
    }
    lastError = out.error;
    if (out.final) break; // e.g. bad key or busy: go to the backup
  }

  if (hasBackup) {
    const timeLeft = deadline - Date.now();
    if (timeLeft >= 3_000) {
      const c = await askClaude(text, Math.min(12_000, timeLeft));
      if ("raw" in c) {
        const draft = cleanDraft(c.raw, text);
        if (draft) {
          const problems = draftProblems(c.raw, text);
          if (problems.length === 0) return Response.json({ ...draft, engine: "claude" });
          console.warn(`Claude backup answer didn't match the text: ${problems.join(", ")}`);
          keep(draft, problems.length, "claude");
        }
      } else {
        console.warn(`Claude backup failed: ${c.error}`);
      }
    }
  }

  const chosen = best as { draft: Draft; engine: Engine } | null;
  if (chosen) return Response.json({ ...addMissingAmounts(chosen.draft, text), engine: chosen.engine });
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
      return {
        error: { status: 503, message: "The AI is busy right now. Please try again in a minute." },
        final: Boolean(process.env.ANTHROPIC_API_KEY?.trim()), // with a backup, hand over straight away
      };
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
