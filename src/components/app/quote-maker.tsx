"use client";

import { useState } from "react";
import { CheckCircle2, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SpeechLang } from "@/hooks/use-recorder";
import type { DraftedQuote } from "@/lib/draft";
import type { DocLang } from "@/lib/doc-labels";
import { calculateTotals } from "@/lib/gst";
import { upsertInvoice } from "@/lib/invoices";
import { emptyParty, type Party } from "@/lib/india";
import { emptyPayment, type PaymentDetails } from "@/lib/payment";
import { KEYS, addDays, isoDate, load, save } from "@/lib/storage";
import { AppHeader } from "./app-shell";
import { DescribeStep } from "./describe-step";
import { InvoicePreviewStep } from "./invoice-preview-step";
import { InvoiceStep, invoiceTax, type InvoiceDraft } from "./invoice-step";
import { PreviewStep } from "./preview-step";
import { ReviewStep, newItem, type AiNote, type QuoteDraft } from "./review-step";

type Step = "describe" | "review" | "preview" | "invoice" | "invoice-preview";

const emptyDraft = (): QuoteDraft => ({ clientName: "", sameState: true, rate: 18, items: [newItem()] });

function makeQuoteNo() {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  return `Q-${ymd}-${Math.floor(100 + Math.random() * 900)}`;
}

const invoiceNo = (seq: number) => `INV-${String(seq).padStart(4, "0")}`;

/** The flow: describe the job, review it, preview the quote, then make and send the invoice. */
export function QuoteMaker({ header, onGoPayments }: { header: React.ReactNode; onGoPayments: () => void }) {
  const [step, setStep] = useState<Step>("describe");
  const [text, setText] = useState("");
  const [lang, setLang] = useState<SpeechLang>("en-IN");
  const [docLang, setDocLang] = useState<DocLang | null>(null); // language of the quote/invoice: the user must choose
  const [draft, setDraft] = useState<QuoteDraft>(emptyDraft);
  const [quote, setQuote] = useState({ no: "", date: "" });
  const [invoice, setInvoice] = useState<InvoiceDraft | null>(null);
  const [returnTo, setReturnTo] = useState<Step>("preview");
  const [drafting, setDrafting] = useState(false);
  const [draftedFrom, setDraftedFrom] = useState("");
  const [aiNote, setAiNote] = useState<AiNote>(null);

  function go(next: Step) {
    setStep(next);
    window.scrollTo(0, 0);
  }

  async function toReview() {
    const job = text.trim();
    const draftKey = `${docLang}|${job}`;
    // Same description (and language) as last time: keep the user's edits.
    if (draftKey === draftedFrom) {
      go("review");
      return;
    }
    // A new job means a new quote and a fresh invoice (no leftover client).
    setInvoice(null);
    setQuote({ no: "", date: "" });
    setDrafting(true);
    try {
      const res = await fetch("/api/draft-quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: job, docLang }),
      });
      const data = (await res.json()) as DraftedQuote & {
        error?: string;
        engine?: "sarvam" | "claude";
        crossChecked?: boolean;
        disagreement?: boolean;
      };
      if (!res.ok || data.error) throw new Error(data.error || "The AI couldn't draft this right now.");
      setDraft({
        ...draft,
        clientName: data.clientName || draft.clientName,
        // A new job starts at 18% unless the description clearly says otherwise
        // (never carry over the previous quote's GST).
        rate: data.gstRate ?? 18,
        items: data.items.map((i) => ({
          ...newItem(i.description),
          amount: i.amount ? String(i.amount) : "",
          rate: i.gst ?? null, // this item's own GST, if it differs from the quote
          gross: i.gross, // price as said, if it included GST
        })),
      });
      const missingPrice = data.items.some((i) => !i.amount);
      const by = data.crossChecked
        ? "Sarvam AI and double-checked by our backup AI"
        : data.engine === "claude"
          ? "our backup AI (Sarvam was busy)"
          : "Sarvam AI";
      setAiNote({
        ok: !data.disagreement,
        message: data.disagreement
          ? "Please double-check: our two AIs read this description differently, so we've used the more careful reading. Check each item and its GST below."
          : missingPrice
            ? `Drafted by ${by}. Some prices weren't mentioned, so please add them below.`
            : `Drafted by ${by} from your description. Please check the details before creating the quote.`,
      });
    } catch (e) {
      // Fall back: start with the description as the first item so the user can carry on.
      setDraft({ ...draft, items: [newItem(job.slice(0, 120))] });
      setAiNote({
        ok: false,
        message: `${e instanceof Error ? e.message : "The AI couldn't draft this."} You can fill in the details yourself below.`,
      });
    } finally {
      setDraftedFrom(draftKey);
      setDrafting(false);
    }
    go("review");
  }

  function toPreview() {
    setQuote({
      no: quote.no || makeQuoteNo(),
      date: new Date().toLocaleDateString(docLang === "hi" ? "hi-IN" : "en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
    });
    go(returnTo === "invoice" ? "invoice" : "preview");
    setReturnTo("preview");
  }

  function toInvoice() {
    if (!invoice) {
      const today = isoDate(new Date());
      setInvoice({
        id: `inv-${Date.now()}`,
        lang: docLang ?? "en",
        title: docLang === "hi" ? "इनवॉइस" : "Invoice",
        subtitle: "",
        showSubtitle: false,
        number: invoiceNo(load<number>(KEYS.invoiceSeq, 0) + 1),
        date: today,
        due: addDays(today, 15),
        by: load<Party>(KEYS.business, emptyParty("me")),
        to: null,
        payment: load<PaymentDetails>(KEYS.payment, emptyPayment()),
      });
    }
    go("invoice");
  }

  function toInvoicePreview() {
    if (!invoice) return;
    // Remember your details, payment details and the last invoice number for next time.
    save(KEYS.business, invoice.by);
    save(KEYS.payment, invoice.payment);
    const seq = load<number>(KEYS.invoiceSeq, 0);
    if (invoice.number === invoiceNo(seq + 1)) save(KEYS.invoiceSeq, seq + 1);
    // Save it to Payments so you can track it and send reminders later.
    const tax = invoiceTax(invoice, draft.rate);
    upsertInvoice({
      id: invoice.id,
      invoice,
      items: draft.items,
      rate: draft.rate,
      totalPaise: calculateTotals(draft.items, tax.rate, tax.sameState).total,
    });
    go("invoice-preview");
  }

  function startOver() {
    setText("");
    setDraft(emptyDraft());
    setQuote({ no: "", date: "" });
    setInvoice(null);
    setDraftedFrom("");
    setAiNote(null);
    setDocLang(null);
    go("describe");
  }

  return (
    <div className="flex flex-1 flex-col">
      {step === "describe" && (
        <>
          {header}
          <DescribeStep
            text={text}
            setText={setText}
            lang={lang}
            setLang={setLang}
            docLang={docLang}
            setDocLang={setDocLang}
            drafting={drafting}
            onNext={toReview}
          />
        </>
      )}
      {step === "review" && (
        <>
          <AppHeader title="Check the details" onBack={() => go(returnTo === "invoice" ? "invoice" : "describe")} />
          <ReviewStep draft={draft} setDraft={setDraft} aiNote={aiNote} onNext={toPreview} />
        </>
      )}
      {step === "preview" && (
        <>
          <AppHeader title="Your quote" onBack={() => go("review")} />
          <PreviewStep
            draft={draft}
            quoteNo={quote.no}
            date={quote.date}
            lang={docLang ?? "en"}
            onInvoice={toInvoice}
            onNew={startOver}
          />
        </>
      )}
      {step === "invoice" && invoice && (
        <>
          <AppHeader title="New invoice" onBack={() => go("preview")} />
          <InvoiceStep
            invoice={invoice}
            setInvoice={setInvoice}
            items={draft.items}
            rate={draft.rate}
            prefillClientName={draft.clientName.trim()}
            onEditItems={() => {
              setReturnTo("invoice");
              go("review");
            }}
            onNext={toInvoicePreview}
          />
        </>
      )}
      {step === "invoice-preview" && invoice && (
        <>
          <AppHeader title="Your invoice" onBack={() => go("invoice")} />
          <InvoicePreviewStep
            invoice={invoice}
            items={draft.items}
            rate={draft.rate}
            footer={
              <div className="mt-5 space-y-3">
                <div className="flex items-center gap-4 rounded-2xl border border-border bg-card p-4">
                  <CheckCircle2 className="size-8 shrink-0 text-primary" aria-hidden="true" />
                  <div>
                    <p className="font-semibold">Saved to Payments</p>
                    <p className="text-[15px] text-muted-foreground">
                      Track whether it&apos;s paid and send polite reminders from the Payments tab.
                    </p>
                  </div>
                </div>
                <Button variant="secondary" size="lg" className="w-full" onClick={onGoPayments}>
                  <Wallet aria-hidden="true" />
                  Go to Payments
                </Button>
                <Button variant="ghost" className="w-full" onClick={startOver}>
                  Start a new quote
                </Button>
              </div>
            }
          />
        </>
      )}
    </div>
  );
}
