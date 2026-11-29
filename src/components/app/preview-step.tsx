"use client";

import { useState } from "react";
import { FileText, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LogoMark } from "@/components/site/logo";
import { calculateTotals, formatINR, formatRoundOff, toPaise, gstNote, itemRate } from "@/lib/gst";
import { BottomBar } from "./app-shell";
import type { QuoteDraft } from "./review-step";
import { docLabels, gstNoteIn, inclGstNote, taxLabel, type DocLang } from "@/lib/doc-labels";

export function PreviewStep({
  draft,
  quoteNo,
  date,
  lang = "en",
  onInvoice,
  onNew,
}: {
  draft: QuoteDraft;
  quoteNo: string;
  date: string;
  lang?: DocLang;
  onInvoice: () => void;
  onNew: () => void;
}) {
  const [status, setStatus] = useState("");
  const totals = calculateTotals(draft.items, draft.rate, draft.sameState);
  const items = draft.items.filter((i) => toPaise(i.amount) > 0);
  const L = docLabels(lang);
  const note = (i: QuoteDraft["items"][number]) => gstNoteIn(gstNote(i, draft.rate), lang);
  const client = draft.clientName.trim() || (lang === "hi" ? "ग्राहक" : "Client");
  const itemName = (d: string) => d || L.item;
  const incl = (i: QuoteDraft["items"][number]) => inclGstNote(i, itemRate(i, draft.rate), lang, formatINR, toPaise);

  async function share() {
    const lines = [
      lang === "hi" ? `${client} ${L.for} ${L.quote} ${quoteNo}` : `Quote ${quoteNo} for ${client}`,
      date,
      "",
      ...items.map((i) => `${itemName(i.description)}${note(i) ? ` (${note(i)})` : ""}: ${formatINR(toPaise(i.amount))}${incl(i) ? ` (${incl(i)})` : ""}`),
      `${L.totalBefore}: ${formatINR(totals.subtotal)}`,
      ...totals.taxes.map((t) => `${taxLabel(t.label, lang)}: ${formatINR(t.paise)}`),
      ...(totals.roundOff ? [`${L.roundOff}: ${formatRoundOff(totals.roundOff)}`] : []),
      `${L.totalAfter}: ${formatINR(totals.total)}`,
      "",
      L.quoteFooter,
    ];
    const text = lines.join("\n");
    try {
      if (navigator.share) {
        await navigator.share({ title: `${L.quote} ${quoteNo}`, text });
        setStatus("");
      } else {
        await navigator.clipboard.writeText(text);
        setStatus("Quote copied. Paste it into WhatsApp or email.");
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") setStatus("Couldn't share. Please try again.");
    }
  }

  return (
    <>
      <main className="mx-auto w-full max-w-lg flex-1 px-4 pt-6 pb-32">
        <article lang={lang} className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <header className="flex items-start justify-between gap-4 border-b border-border pb-4">
            <div className="flex items-center gap-2.5">
              <LogoMark />
              <div>
                <p className="font-heading text-lg font-bold leading-tight">{L.quote}</p>
                <p className="text-[14px] text-muted-foreground">{quoteNo}</p>
              </div>
            </div>
            <p className="text-right text-[14px] text-muted-foreground">{date}</p>
          </header>

          <div className="py-4">
            <p className="text-[14px] text-muted-foreground">{L.preparedFor}</p>
            <p className="text-lg font-semibold">{client}</p>
          </div>

          <ul className="divide-y divide-border border-y border-border">
            {items.map((i) => (
              <li key={i.id} className="flex justify-between gap-4 py-3">
                <span>
                  {itemName(i.description)}
                  {note(i) && <span className="ml-1.5 text-[13px] text-muted-foreground">({note(i)})</span>}
                  {incl(i) && <span className="mt-0.5 block text-[13px] text-muted-foreground">{incl(i)}</span>}
                </span>
                <span className="shrink-0 font-medium">{formatINR(toPaise(i.amount))}</span>
              </li>
            ))}
          </ul>

          <div className="pt-3">
            <div className="flex justify-between py-1 text-muted-foreground">
              <span>{L.totalBefore}</span>
              <span>{formatINR(totals.subtotal)}</span>
            </div>
            {totals.taxes.map((t) => (
              <div key={t.label} className="flex justify-between py-1 text-muted-foreground">
                <span>{taxLabel(t.label, lang)}</span>
                <span>{formatINR(t.paise)}</span>
              </div>
            ))}
            {totals.roundOff !== 0 && (
              <div className="flex justify-between py-1 text-muted-foreground">
                <span>{L.roundOff}</span>
                <span>{formatRoundOff(totals.roundOff)}</span>
              </div>
            )}
            <div className="mt-2 flex items-center justify-between rounded-xl bg-brand-soft px-4 py-3">
              <span className="font-semibold">{L.totalAfter}</span>
              <span className="font-heading text-2xl font-bold text-primary">{formatINR(totals.total)}</span>
            </div>
          </div>

          <p className="mt-4 text-[14px] text-muted-foreground">{L.validFor}</p>
        </article>

        <p className="mt-4 min-h-6 text-center text-[15px] text-primary" aria-live="polite">
          {status}
        </p>
        <Button variant="ghost" className="w-full" onClick={onNew}>
          Start a new quote
        </Button>
      </main>

      <BottomBar>
        <Button variant="outline" size="lg" className="flex-1" onClick={share}>
          <Share2 aria-hidden="true" />
          Share
        </Button>
        <Button size="lg" className="flex-[2]" onClick={onInvoice}>
          <FileText aria-hidden="true" />
          Make invoice
        </Button>
      </BottomBar>
    </>
  );
}
