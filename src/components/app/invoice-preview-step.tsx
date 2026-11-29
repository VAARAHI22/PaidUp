"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { calculateTotals, formatINR, formatRoundOff, toPaise, type GstRate, type LineItem, gstNote, itemRate } from "@/lib/gst";
import { stateName, type Party } from "@/lib/india";
import { upiPayLink } from "@/lib/payment";
import { docDate, docLabels, gstNoteIn, inclGstNote, taxLabel, type DocLang } from "@/lib/doc-labels";
import { BottomBar } from "./app-shell";
import { invoiceTax, type InvoiceDraft } from "./invoice-step";
import { UpiQr } from "./upi-qr";
import { downloadFile, invoicePdf } from "@/lib/invoice-pdf";

export function InvoicePreviewStep({
  invoice,
  items,
  rate,
  footer,
  paidPaise = 0,
}: {
  invoice: InvoiceDraft;
  items: LineItem[];
  rate: GstRate;
  footer?: React.ReactNode;
  paidPaise?: number; // money already received (part payments)
}) {
  const [status, setStatus] = useState("");
  const [preparing, setPreparing] = useState(false);
  const articleRef = useRef<HTMLElement>(null);
  const pdfJob = useRef<{ key: string; promise: Promise<File> } | null>(null);
  const tax = invoiceTax(invoice, rate);
  const totals = calculateTotals(items, tax.rate, tax.sameState);
  const lines = items.filter((i) => toPaise(i.amount) > 0);
  const to = invoice.to!;
  const lang = invoice.lang;
  const L = docLabels(lang);
  const d = (iso: string) => docDate(iso, lang);
  const note = (i: LineItem) => gstNoteIn(gstNote(i, rate), lang);
  const itemName = (s: string) => s || L.item;
  const incl = (i: LineItem) => inclGstNote(i, itemRate(i, tax.rate), lang, formatINR, toPaise);
  const { bank, upi } = invoice.payment;
  const due = Math.max(0, totals.total - paidPaise);
  const upiLink = upi
    ? upiPayLink({ upi, payeeName: invoice.by.name, paise: due, note: `${invoice.title} ${invoice.number}` })
    : "";

  async function shareText() {
    const text = [
      lang === "hi"
        ? `${invoice.by.name} ${L.from} ${invoice.title} ${invoice.number}`
        : `${invoice.title} ${invoice.number} from ${invoice.by.name}`,
      `${L.to}: ${to.name}`,
      `${L.date}: ${d(invoice.date)}${invoice.due ? `, ${L.due} ${d(invoice.due)}` : ""}`,
      "",
      ...lines.map((i) => `${itemName(i.description)}${note(i) ? ` (${note(i)})` : ""}: ${formatINR(toPaise(i.amount))}${incl(i) ? ` (${incl(i)})` : ""}`),
      `${L.totalBefore}: ${formatINR(totals.subtotal)}`,
      ...totals.taxes.map((t) => `${taxLabel(t.label, lang)}: ${formatINR(t.paise)}`),
      ...(totals.roundOff ? [`${L.roundOff}: ${formatRoundOff(totals.roundOff)}`] : []),
      `${L.totalAfter}: ${formatINR(totals.total)}`,
      ...(paidPaise > 0 ? [`${L.received}: ${formatINR(paidPaise)}`, `${L.balanceDue}: ${formatINR(due)}`] : []),
      ...(upi || bank ? ["", `${L.howToPay}:`] : []),
      ...(upi ? [`UPI: ${upi}`] : []),
      ...(bank
        ? [
            `${L.bank}: ${bank.holder}${bank.bank ? `, ${bank.bank}` : ""}`,
            `${L.accountNo}: ${bank.account}`,
            `IFSC: ${bank.ifsc}`,
          ]
        : []),
      "",
      L.thanks,
    ].join("\n");
    try {
      if (navigator.share) {
        await navigator.share({ title: `${invoice.title} ${invoice.number}`, text });
        setStatus("");
      } else {
        await navigator.clipboard.writeText(text);
        setStatus("Invoice copied. Paste it into WhatsApp or email.");
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") setStatus("Couldn't share. Please try again.");
    }
  }

  // The PDF is made in the background as soon as the invoice shows, so Share is instant.
  const pdfKey = JSON.stringify([invoice, items, rate, paidPaise]);
  const fileName = `${lang === "hi" ? "Invoice" : invoice.title || "Invoice"}-${invoice.number || "draft"}.pdf`.replace(/[^\w.-]+/g, "-");

  function getPdf(): Promise<File> {
    if (pdfJob.current?.key === pdfKey) return pdfJob.current.promise;
    if (!articleRef.current) return Promise.reject(new Error("Invoice not ready"));
    const promise = invoicePdf(articleRef.current, fileName);
    const job = { key: pdfKey, promise };
    pdfJob.current = job;
    promise.catch(() => {
      if (pdfJob.current === job) pdfJob.current = null;
    });
    return promise;
  }

  useEffect(() => {
    const node = articleRef.current;
    if (!node) return;
    const t = setTimeout(() => {
      if (pdfJob.current?.key === pdfKey) return;
      const promise = invoicePdf(node, fileName);
      const job = { key: pdfKey, promise };
      pdfJob.current = job;
      promise.catch(() => {
        if (pdfJob.current === job) pdfJob.current = null;
      });
    }, 1200); // give the QR code a moment to appear
    return () => clearTimeout(t);
  }, [pdfKey, fileName]);

  async function sharePdf() {
    let file: File;
    setPreparing(true);
    setStatus("Preparing PDF…");
    try {
      file = await getPdf();
    } catch {
      setPreparing(false);
      setStatus("");
      return shareText(); // couldn't make the PDF: share the text instead
    }
    setPreparing(false);
    setStatus("");
    const message =
      lang === "hi"
        ? `${invoice.by.name} ${L.from} ${invoice.title} ${invoice.number}। ${paidPaise > 0 ? L.balanceDue : L.totalAfter}: ${formatINR(due)}`
        : `${invoice.title} ${invoice.number} from ${invoice.by.name}. ${paidPaise > 0 ? L.balanceDue : L.totalAfter}: ${formatINR(due)}`;
    const data = { files: [file], title: `${invoice.title} ${invoice.number}`, text: message };
    if (navigator.canShare?.(data)) {
      try {
        await navigator.share(data);
      } catch (e) {
        const name = (e as Error).name;
        if (name === "NotAllowedError") setStatus("PDF is ready. Tap Share invoice again.");
        else if (name !== "AbortError") setStatus("Couldn't share. Please try again.");
      }
    } else {
      downloadFile(file);
      setStatus("PDF downloaded. Attach it in WhatsApp or email.");
    }
  }

  async function savePdf() {
    setPreparing(true);
    setStatus("Preparing PDF…");
    try {
      downloadFile(await getPdf());
      setStatus("PDF saved.");
    } catch {
      setStatus("");
      window.print(); // fallback: the browser's own Save as PDF
    } finally {
      setPreparing(false);
    }
  }

  return (
    <>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-6 pb-32 print:max-w-none print:p-0">
        <article ref={articleRef} lang={lang ?? "en"} className="rounded-2xl border border-border bg-card p-5 sm:p-8 print:rounded-none print:border-0 print:p-0">
          <header className="border-b border-border pb-5">
            <div>
              <h2 className="text-3xl font-bold">{invoice.title}</h2>
              {invoice.subtitle && <p className="mt-1 text-muted-foreground">{invoice.subtitle}</p>}
              <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[15px]">
                <Meta label={L.invoiceNo} value={invoice.number} />
                <Meta label={L.invoiceDate} value={d(invoice.date)} />
                {invoice.due && <Meta label={L.dueDate} value={d(invoice.due)} />}
              </dl>
            </div>
          </header>

          <div data-pdf="two-cols" className="grid gap-4 py-5 sm:grid-cols-2">
            <PartyBlock heading={L.billedBy} party={invoice.by} lang={lang} />
            <PartyBlock heading={L.billedTo} party={to} lang={lang} />
          </div>

          <table className="w-full border-y border-border text-left">
            <thead>
              <tr className="text-[14px] text-muted-foreground">
                <th className="py-2.5 font-medium">#</th>
                <th className="py-2.5 font-medium">{L.item}</th>
                <th className="py-2.5 text-right font-medium">{L.amount}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border border-t border-border">
              {lines.map((i, n) => (
                <tr key={i.id}>
                  <td className="w-8 py-3 align-top text-muted-foreground">{n + 1}</td>
                  <td className="py-3 pr-4">
                    {itemName(i.description)}
                    {note(i) && <span className="ml-1.5 text-[13px] text-muted-foreground">({note(i)})</span>}
                    {incl(i) && <span className="mt-0.5 block text-[13px] text-muted-foreground">{incl(i)}</span>}
                  </td>
                  <td className="py-3 text-right whitespace-nowrap">{formatINR(toPaise(i.amount))}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="ml-auto max-w-xs pt-3">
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
            {paidPaise > 0 && (
              <>
                <div className="mt-2 flex justify-between py-1 text-muted-foreground">
                  <span>{L.received}</span>
                  <span>−{formatINR(paidPaise)}</span>
                </div>
                <div className="flex justify-between py-1 text-lg font-semibold">
                  <span>{L.balanceDue}</span>
                  <span>{formatINR(due)}</span>
                </div>
              </>
            )}
          </div>

          {(upi || bank) && due > 0 && (
            <section className="mt-6 rounded-xl border border-border p-4 sm:p-5 print:break-inside-avoid">
              <h3 className="text-lg font-semibold">{L.howToPay}</h3>
              <div data-pdf="row" className="mt-3 flex flex-col gap-5 sm:flex-row sm:items-start">
                {upi && (
                  <div data-pdf="qr-row" className="flex flex-col items-center gap-3 text-center sm:flex-row sm:items-center sm:gap-4 sm:text-left">
                    <UpiQr link={upiLink} label={`UPI QR code to pay ${formatINR(due)} to ${invoice.by.name}`} />
                    <div>
                      <p className="font-semibold">{L.scanToPay}: {formatINR(due)}</p>
                      <p className="mt-1 text-[15px] text-muted-foreground">{L.anyUpiApp}</p>
                      <p className="mt-2 text-[15px] break-all">
                        {L.upiId}: <span className="font-medium">{upi}</span>
                      </p>
                    </div>
                  </div>
                )}
                {bank && (
                  <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[15px] sm:border-l sm:border-border sm:pl-5">
                    <dt className="col-span-2 mb-1 font-semibold">{L.bankTransfer}</dt>
                    <dt className="text-muted-foreground">{L.name}</dt>
                    <dd className="font-medium">{bank.holder}</dd>
                    {bank.bank && (
                      <>
                        <dt className="text-muted-foreground">{L.bank}</dt>
                        <dd className="font-medium">{bank.bank}</dd>
                      </>
                    )}
                    <dt className="text-muted-foreground">{L.accountNo}</dt>
                    <dd className="font-medium break-all">{bank.account}</dd>
                    <dt className="text-muted-foreground">IFSC</dt>
                    <dd className="font-medium">{bank.ifsc}</dd>
                  </dl>
                )}
              </div>
            </section>
          )}

          <p className="mt-5 text-[14px] text-muted-foreground">
            {L.placeOfSupply}: {stateName(to.state)}.
          </p>
        </article>

        <div className="print:hidden">
          <p className="mt-4 min-h-6 text-center text-[15px] text-primary" aria-live="polite">
            {status}
          </p>
          {footer}
        </div>
      </main>

      <BottomBar>
        <Button variant="outline" size="lg" className="flex-1" onClick={savePdf} disabled={preparing}>
          <Download aria-hidden="true" />
          PDF
        </Button>
        <Button size="lg" className="flex-[2]" onClick={sharePdf} disabled={preparing}>
          <Share2 aria-hidden="true" />
          Share invoice
        </Button>
      </BottomBar>
    </>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </>
  );
}

function PartyBlock({ heading, party, lang }: { heading: string; party: Party; lang?: DocLang }) {
  const L = docLabels(lang);
  return (
    <div className="rounded-xl bg-muted/60 p-4 print:bg-transparent print:p-0">
      <p className="text-[14px] font-semibold text-primary">{heading}</p>
      <p className="mt-1 text-lg font-semibold break-words">{party.name}</p>
      {party.address && <p className="whitespace-pre-line text-muted-foreground">{party.address}</p>}
      <p className="text-muted-foreground">{stateName(party.state)}, {L.india}</p>
      {party.gstin ? (
        <p className="mt-1 text-[15px]">GSTIN: {party.gstin}</p>
      ) : (
        party.registered === false && <p className="mt-1 text-[15px]">GSTIN: {L.unregistered}</p>
      )}
      {party.pan && <p className="text-[15px]">PAN: {party.pan}</p>}
    </div>
  );
}
