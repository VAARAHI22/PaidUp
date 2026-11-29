"use client";

import { useCallback } from "react";
import { Loader2, Mic, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  MAX_SECONDS,
  useRecorder,
  type SpeechLang,
} from "@/hooks/use-recorder";
import type { DocLang } from "@/lib/doc-labels";
import { cn } from "@/lib/utils";
import { BottomBar } from "./app-shell";

const examples = [
  "Logo and brand guide for Priya Sharma in Pune. Logo ₹12,000, brand guide ₹8,000, plus GST.",
  "Wedding photography for Rahul, one day shoot and 200 edited photos, ₹45,000.",
];

export function DescribeStep({
  text,
  setText,
  lang,
  setLang,
  docLang,
  setDocLang,
  drafting,
  onNext,
}: {
  text: string;
  setText: (fn: (prev: string) => string) => void;
  lang: SpeechLang;
  setLang: (l: SpeechLang) => void;
  docLang: DocLang | null; // nothing chosen yet = null
  setDocLang: (l: DocLang) => void;
  drafting: boolean;
  onNext: () => void;
}) {
  const append = useCallback(
    (spoken: string) =>
      setText((prev) => (prev.trim() ? `${prev.trim()} ${spoken}` : spoken)),
    [setText],
  );
  const { state, seconds, error, start, stop } = useRecorder(append);
  const listening = state === "recording";
  const busy = state !== "idle";

  return (
    <>
      <main className="mx-auto w-full max-w-lg flex-1 px-4 pt-6 pb-32">
        <h2 className="text-2xl font-bold">Describe the job</h2>
        <p className="mt-1.5 text-muted-foreground">
          Say or type it in your own words: who it&apos;s for, what you did and
          the price.
        </p>

        <p id="speak-lang-label" className="mt-6 font-medium">
          I&apos;ll speak in
        </p>
        <div
          className="mt-2 flex gap-2"
          role="group"
          aria-labelledby="speak-lang-label"
        >
          {(
            [
              ["en-IN", "English"],
              ["hi-IN", "हिन्दी"],
            ] as const
          ).map(([code, label]) => (
            <button
              key={code}
              type="button"
              aria-pressed={lang === code}
              disabled={busy}
              onClick={() => setLang(code)}
              className={cn(
                "h-11 rounded-full border px-5 font-medium transition-colors disabled:opacity-60",
                lang === code
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card hover:bg-brand-soft",
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="mt-6 flex flex-col items-center">
          <button
            type="button"
            onClick={() => (listening ? stop() : start(lang))}
            disabled={state === "transcribing" || state === "starting"}
            aria-label={listening ? "Stop recording" : "Start voice recording"}
            className={cn(
              "inline-flex size-20 items-center justify-center rounded-full text-primary-foreground transition-colors disabled:opacity-70",
              listening
                ? "bg-destructive ring-8 ring-destructive/20"
                : "bg-primary hover:bg-primary/90",
            )}
          >
            {state === "transcribing" || state === "starting" ? (
              <Loader2 className="size-8 animate-spin" />
            ) : listening ? (
              <Square className="size-7 fill-current" />
            ) : (
              <Mic className="size-8" />
            )}
          </button>
          <p className="mt-3 font-medium" aria-live="polite">
            {state === "transcribing"
              ? "Turning your voice into text…"
              : state === "starting"
                ? "Starting microphone… wait for “Speak now”"
                : listening
                  ? `Speak now · 0:${String(seconds).padStart(2, "0")} / 0:${MAX_SECONDS}. Tap to finish`
                  : `Tap to speak (up to ${MAX_SECONDS} seconds)`}
          </p>
          {listening && (
            <div
              className="mt-2 h-1.5 w-40 overflow-hidden rounded-full bg-muted"
              aria-hidden="true"
            >
              <div
                className="h-full bg-destructive transition-[width] duration-300"
                style={{
                  width: `${Math.min(100, (seconds / MAX_SECONDS) * 100)}%`,
                }}
              />
            </div>
          )}
          {error && (
            <p role="alert" className="mt-2 text-center text-destructive">
              {error}
            </p>
          )}
        </div>

        <div className="mt-6">
          <Label htmlFor="job" className="flex-wrap gap-x-1.5">
            Or type it here
            <span className="font-normal text-muted-foreground">
              (English for now, more languages coming soon)
            </span>
          </Label>
          <Textarea
            id="job"
            className="mt-2"
            value={text}
            onChange={(e) => setText(() => e.target.value)}
            placeholder="e.g. Website design for Anil Traders in Delhi, 5 pages, ₹30,000 plus GST"
          />
        </div>

        <div
          className={cn(
            "mt-6 rounded-xl border bg-card p-4",
            text.trim() && !docLang ? "border-primary" : "border-border",
          )}
        >
          <p className="text-[15px] font-medium">
            Select your invoice language
          </p>
          <p className="mt-0.5 text-[14px] text-muted-foreground">
            The quote and invoice your client gets will be in this language.
          </p>
          <div
            className="mt-3 grid grid-cols-2 gap-2"
            role="group"
            aria-label="Quote and invoice language"
          >
            {(
              [
                ["en", "English"],
                ["hi", "हिन्दी"],
              ] as const
            ).map(([code, label]) => (
              <button
                key={code}
                type="button"
                aria-pressed={docLang === code}
                onClick={() => setDocLang(code)}
                className={cn(
                  "h-11 rounded-lg border font-medium transition-colors",
                  docLang === code
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card hover:bg-brand-soft",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {!text.trim() && (
          <div className="mt-6">
            <p className="text-[15px] font-medium text-muted-foreground">
              Try an example
            </p>
            <ul className="mt-2 space-y-2">
              {examples.map((ex) => (
                <li key={ex}>
                  <button
                    type="button"
                    onClick={() => setText(() => ex)}
                    className="w-full rounded-xl border border-border bg-card px-4 py-3 text-left leading-relaxed hover:bg-brand-soft"
                  >
                    {ex}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </main>

      <BottomBar>
        <div className="flex w-full flex-col gap-2">
          {text.trim() && !docLang && !busy && (
            <p className="text-center text-[14px] text-muted-foreground">
              Select your invoice language to continue
            </p>
          )}
          <Button
            size="lg"
            className="w-full"
            disabled={!text.trim() || !docLang || busy || drafting}
            onClick={onNext}
          >
            {drafting ? (
              <>
                <Loader2 className="animate-spin" aria-hidden="true" />
                Drafting with AI…
              </>
            ) : (
              "Draft quote"
            )}
          </Button>
        </div>
      </BottomBar>
    </>
  );
}
