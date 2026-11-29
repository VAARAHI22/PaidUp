// Server-only backup AI: Claude drafts the quote when Sarvam is slow, busy or wrong.
// The key (ANTHROPIC_API_KEY) is read on the server and never sent to the browser.
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import * as z from "zod/v4";
import { SYSTEM_PROMPT } from "./draft-prompt";

// The exact shape Claude must reply in (structured outputs guarantee it).
const QuoteDraftSchema = z.object({
  clientName: z.string(),
  items: z.array(
    z.object({ description: z.string(), amount: z.number(), gst: z.number().nullable(), gstIncluded: z.boolean().nullable() })
  ),
  gstRate: z.number().nullable(),
  pricesIncludeGst: z.boolean(),
});

let client: Anthropic | null = null;

export async function askClaude(
  text: string,
  timeoutMs: number,
  system: string = SYSTEM_PROMPT
): Promise<{ raw: unknown } | { error: string }> {
  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
  if (!apiKey) return { error: "no ANTHROPIC_API_KEY set" };
  client ??= new Anthropic({ apiKey, maxRetries: 0 });

  try {
    const response = await client.messages.parse(
      {
        model: "claude-haiku-5-5", // fast and low-cost; a quote is a short, simple task
        max_tokens: 4000,
        system,
        messages: [{ role: "user", content: text }],
        output_config: { effort: "low", format: zodOutputFormat(QuoteDraftSchema) },
      },
      { timeout: timeoutMs }
    );
    if (response.stop_reason === "refusal") return { error: "declined the request" };
    if (!response.parsed_output) return { error: `no usable reply (stop: ${response.stop_reason})` };
    return { raw: response.parsed_output };
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) return { error: "the Anthropic key was not accepted" };
    if (e instanceof Anthropic.RateLimitError) return { error: "rate limited" };
    if (e instanceof Anthropic.APIConnectionTimeoutError) return { error: "timed out" };
    if (e instanceof Anthropic.APIError) return { error: `API error ${e.status ?? ""}` };
    return { error: "unexpected error" };
  }
}
