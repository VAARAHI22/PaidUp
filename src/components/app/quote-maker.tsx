"use client";

import { useState } from "react";
import type { SpeechLang } from "@/hooks/use-speech";
import { AppHeader } from "./app-shell";
import { DescribeStep } from "./describe-step";
import { PreviewStep } from "./preview-step";
import { ReviewStep, newItem, type QuoteDraft } from "./review-step";

type Step = "describe" | "review" | "preview";

const emptyDraft = (): QuoteDraft => ({ clientName: "", sameState: true, rate: 18, items: [newItem()] });

function makeQuoteNo() {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  return `Q-${ymd}-${Math.floor(100 + Math.random() * 900)}`;
}

/** The quote flow: describe the job, review the details, then preview and share. */
export function QuoteMaker() {
  const [step, setStep] = useState<Step>("describe");
  const [text, setText] = useState("");
  const [lang, setLang] = useState<SpeechLang>("en-IN");
  const [draft, setDraft] = useState<QuoteDraft>(emptyDraft);
  const [quote, setQuote] = useState({ no: "", date: "" });

  function go(next: Step) {
    setStep(next);
    window.scrollTo(0, 0);
  }

  function toReview() {
    // Until AI drafting is connected, start the first item with the job description.
    const untouched = draft.items.length === 1 && !draft.items[0].description && !draft.items[0].amount;
    if (untouched) setDraft({ ...draft, items: [newItem(text.trim())] });
    go("review");
  }

  function toPreview() {
    setQuote({
      no: quote.no || makeQuoteNo(),
      date: new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }),
    });
    go("preview");
  }

  function startOver() {
    setText("");
    setDraft(emptyDraft());
    setQuote({ no: "", date: "" });
    go("describe");
  }

  return (
    <div className="flex min-h-dvh flex-col">
      {step === "describe" && (
        <>
          <AppHeader title="New quote" />
          <DescribeStep text={text} setText={setText} lang={lang} setLang={setLang} onNext={toReview} />
        </>
      )}
      {step === "review" && (
        <>
          <AppHeader title="Check the details" onBack={() => go("describe")} />
          <ReviewStep draft={draft} setDraft={setDraft} onNext={toPreview} />
        </>
      )}
      {step === "preview" && (
        <>
          <AppHeader title="Your quote" onBack={() => go("review")} />
          <PreviewStep draft={draft} quoteNo={quote.no} date={quote.date} onEdit={() => go("review")} onNew={startOver} />
        </>
      )}
    </div>
  );
}
