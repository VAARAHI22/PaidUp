// Server-only: turns a short voice recording into text using Sarvam speech-to-text.
// The API key stays on the server and is never sent to the browser.

import { dedupeRepeats, wordsToNumbers } from "@/lib/draft";
import { hindiToNumbers } from "@/lib/hindi";

const SARVAM_STT_URL = "https://api.sarvam.ai/speech-to-text";
const MAX_BYTES = 5 * 1024 * 1024; // 30 seconds of compressed audio is far below this

function fail(status: number, error: string) {
  return Response.json({ error }, { status });
}

export async function POST(request: Request) {
  const key = process.env.SARVAM_API_KEY?.trim();
  if (!key) return fail(500, "Voice is not set up yet (missing SARVAM_API_KEY).");

  let audio: File;
  let lang: "hi-IN" | "en-IN";
  try {
    const form = await request.formData();
    const f = form.get("audio");
    if (!(f instanceof File) || f.size === 0) return fail(400, "No recording received. Please try again.");
    if (f.size > MAX_BYTES) return fail(400, "That recording is too long. Please keep it under 30 seconds.");
    audio = f;
    lang = form.get("lang") === "hi-IN" ? "hi-IN" : "en-IN";
  } catch {
    return fail(400, "Bad request.");
  }

  const body = new FormData();
  body.append("file", audio, audio.name || "recording.webm");
  body.append("model", "saaras:v4");
  // Hindi: keep English words (GST, logo, design) in English and Hindi in Devanagari.
  body.append("mode", lang === "hi-IN" ? "codemix" : "transcribe");
  body.append("language_code", lang);
  body.append(
    "keyterms",
    JSON.stringify(["GST", "UPI", "invoice", "quote", "logo", "website", "design", "lakh", "hazaar", "wedding", "photography", "album", "brand guide", "social media", "reels"])
  );

  let res: Response;
  try {
    res = await fetch(SARVAM_STT_URL, {
      method: "POST",
      headers: { "api-subscription-key": key },
      body,
      signal: AbortSignal.timeout(45_000),
      cache: "no-store",
    });
  } catch {
    return fail(504, "Voice took too long to process. Please try again.");
  }

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    console.error("Sarvam STT error", res.status, detail.slice(0, 300));
    if (res.status === 403) return fail(502, "The AI key was not accepted. Please check SARVAM_API_KEY.");
    if (res.status === 429) return fail(503, "Voice is busy right now. Please try again in a minute.");
    if (/30 seconds/.test(detail)) return fail(400, "That recording is too long. Please keep it under 30 seconds.");
    return fail(502, "Couldn't understand the recording. Please try again or type instead.");
  }

  try {
    const data = (await res.json()) as { transcript?: string };
    // Drop words said twice in a row, and always write spoken numbers as figures.
    const transcript = hindiToNumbers(wordsToNumbers(dedupeRepeats((data.transcript ?? "").trim())));
    if (!transcript) return fail(422, "Didn't catch anything. Please speak a little closer to the mic.");
    return Response.json({ transcript });
  } catch {
    return fail(502, "Couldn't read the voice result. Please try again.");
  }
}
