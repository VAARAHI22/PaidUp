"use client";

import { useCallback } from "react";
import { Loader2, Mic, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useSpeech, type SpeechLang } from "@/hooks/use-speech";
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
  drafting,
  onNext,
}: {
  text: string;
  setText: (fn: (prev: string) => string) => void;
  lang: SpeechLang;
  setLang: (l: SpeechLang) => void;
  drafting: boolean;
  onNext: () => void;
}) {
  const append = useCallback(
    (spoken: string) => setText((prev) => (prev.trim() ? `${prev.trim()} ${spoken}` : spoken)),
    [setText]
  );
  const { listening, interim, error, start, stop } = useSpeech(append);

  return (
    <>
      <main className="mx-auto w-full max-w-lg flex-1 px-4 pt-6 pb-32">
        <h2 className="text-2xl font-bold">Describe the job</h2>
        <p className="mt-1.5 text-muted-foreground">
          Say or type it in your own words: who it&apos;s for, what you did and the price.
        </p>

        <div className="mt-6 flex gap-2" role="group" aria-label="Speaking language">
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
              disabled={listening}
              onClick={() => setLang(code)}
              className={cn(
                "h-11 rounded-full border px-5 font-medium transition-colors disabled:opacity-60",
                lang === code
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card hover:bg-brand-soft"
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
            aria-label={listening ? "Stop recording" : "Start voice typing"}
            className={cn(
              "inline-flex size-20 items-center justify-center rounded-full text-primary-foreground transition-colors",
              listening ? "bg-destructive ring-8 ring-destructive/20" : "bg-primary hover:bg-primary/90"
            )}
          >
            {listening ? <Square className="size-7 fill-current" /> : <Mic className="size-8" />}
          </button>
          <p className="mt-3 font-medium" aria-live="polite">
            {listening ? "Listening… tap to stop" : "Tap to speak"}
          </p>
          {interim && <p className="mt-1 text-center text-muted-foreground italic">{interim}</p>}
          {error && (
            <p role="alert" className="mt-2 text-center text-destructive">
              {error}
            </p>
          )}
        </div>

        <div className="mt-6">
          <Label htmlFor="job">Or type it here</Label>
          <Textarea
            id="job"
            className="mt-2"
            value={text}
            onChange={(e) => setText(() => e.target.value)}
            placeholder="e.g. Website design for Anil Traders in Delhi, 5 pages, ₹30,000 plus GST"
          />
        </div>

        {!text.trim() && (
          <div className="mt-6">
            <p className="text-[15px] font-medium text-muted-foreground">Try an example</p>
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
        <Button size="lg" className="w-full" disabled={!text.trim() || listening || drafting} onClick={onNext}>
          {drafting ? (
            <>
              <Loader2 className="animate-spin" aria-hidden="true" />
              Drafting with AI…
            </>
          ) : (
            "Draft quote"
          )}
        </Button>
      </BottomBar>
    </>
  );
}
