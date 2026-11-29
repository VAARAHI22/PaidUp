"use client";

import { useState } from "react";
import { Download, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { calculateTotals, formatINR, formatRoundOff, toPaise, type GstRate, type LineItem, gstNote } from "@/lib/gst";
import { stateName, type Party } from "@/lib/india";
import { upiPayLink } from "@/lib/payment";
import { displayDate } from "@/lib/storage";
import { BottomBar } from "./app-shell";
import { invoiceTax, type InvoiceDraft } from "./invoice-step";
import { UpiQr } from "./upi-qr";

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
  const tax = invoiceTax(invoice, rate);
  const totals = calculateTotals(items, tax.rate, tax.sameState);
  const lines = items.filter((i) => toPaise(i.amount) > 0);
  const to = invoice.to!;
  const { bank, upi } = invoice.payment;
  const due = Math.max(0, totals.total - paidPaise);
  const upiLink = upi
    ? upiPayLink({ upi, payeeName: invoice.by.name, paise: due, note: `${invoice.title} ${invoice.number}` })
    : "";

  async function share() {
    const text = [
      `${invoice.title} ${invoice.number} from ${invoice.by.name}`,
      `To: ${to.name}`,
      `Date: ${displayDate(invoice.date)}${invoice.due ? `, due ${displayDate(invoice.due)}` : ""}`,
      "",
      ...lines.map((i) => `${i.description || "Item"}${gstNote(i, rate) ? ` (${gstNote(i, rate)})` : ""}: ${formatINR(toPaise(i.amount))}`),
      ...totals.taxes.map((t) => `${t.label}: ${formatINR(t.paise)}`),
      ...(totals.roundOff ? [`Round off: ${formatRoundOff(totals.roundOff)}`] : []),
      `Total amount before tax: ${formatINR(totals.subtotal)}`,
      `Total amount after tax: ${formatINR(totals.total)}`,
      ...(paidPaise > 0 ? [`Received: ${formatINR(paidPaise)}`, `Balance due: ${formatINR(due)}`] : []),
      ...(upi || bank ? ["", "How to pay:"] : []),
      ...(upi ? [`UPI: ${upi}`] : []),
      ...(bank
        ? [
            `Bank: ${bank.holder}${bank.bank ? `, ${bank.bank}` : ""}`,
            `Account no.: ${bank.account}`,
            `IFSC: ${bank.ifsc}`,
          ]
        : []),
      "",
      "Thank you for your business. Made with PaidUp.",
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

  return (
    <>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-6 pb-32 print:max-w-none print:p-0">
        <article className="rounded-2xl border border-border bg-card p-5 sm:p-8 print:rounded-none print:border-0 print:p-0">
          <header className="border-b border-border pb-5">
            <div>
              <h2 className="text-3xl font-bold">{invoice.title}</h2>
              {invoice.subtitle && <p className="mt-1 text-muted-foreground">{invoice.subtitle}</p>}
              <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[15px]">
                <Meta label="Invoice No" value={invoice.number} />
                <Meta label="Invoice Date" value={displayDate(invoice.date)} />
                {invoice.due && <Meta label="Due Date" value={displayDate(invoice.due)} />}
              </dl>
            </div>
          </header>

          <div className="grid gap-4 py-5 sm:grid-cols-2">
            <PartyBlock heading="Billed By" party={invoice.by} />
            <PartyBlock heading="Billed To" party={to} />
          </div>

          <table className="w-full border-y border-border text-left">
            <thead>
              <tr className="text-[14px] text-muted-foreground">
                <th className="py-2.5 font-medium">#</th>
                <th className="py-2.5 font-medium">Item</th>
                <th className="py-2.5 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border border-t border-border">
              {lines.map((i, n) => (
                <tr key={i.id}>
                  <td className="w-8 py-3 align-top text-muted-foreground">{n + 1}</td>
                  <td className="py-3 pr-4">
                    {i.description || "Item"}
                    {gstNote(i, rate) && (
                    <span className="ml-1.5 text-[13px] text-muted-foreground">({gstNote(i, rate)})</span>
                  )}
                  </td>
                  <td className="py-3 text-right whitespace-nowrap">{formatINR(toPaise(i.amount))}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="ml-auto max-w-xs pt-3">
            <div className="flex justify-between py-1 text-muted-foreground">
              <span>Total amount before tax</span>
              <span>{formatINR(totals.subtotal)}</span>
            </div>
            {totals.taxes.map((t) => (
              <div key={t.label} className="flex justify-between py-1 text-muted-foreground">
                <span>{t.label}</span>
                <span>{formatINR(t.paise)}</span>
              </div>
            ))}
            {totals.roundOff !== 0 && (
              <div className="flex justify-between py-1 text-muted-foreground">
                <span>Round off</span>
                <span>{formatRoundOff(totals.roundOff)}</span>
              </div>
            )}
            <div className="mt-2 flex items-center justify-between rounded-xl bg-brand-soft px-4 py-3">
              <span className="font-semibold">Total amount after tax</span>
              <span className="font-heading text-2xl font-bold text-primary">{formatINR(totals.total)}</span>
            </div>
            {paidPaise > 0 && (
              <>
                <div className="mt-2 flex justify-between py-1 text-muted-foreground">
                  <span>Received</span>
                  <span>−{formatINR(paidPaise)}</span>
                </div>
                <div className="flex justify-between py-1 text-lg font-semibold">
                  <span>Balance due</span>
                  <span>{formatINR(due)}</span>
                </div>
              </>
            )}
          </div>

          {(upi || bank) && due > 0 && (
            <section className="mt-6 rounded-xl border border-border p-4 sm:p-5 print:break-inside-avoid">
              <h3 className="text-lg font-semibold">How to pay</h3>
              <div className="mt-3 flex flex-col gap-5 sm:flex-row sm:items-start">
                {upi && (
                  <div className="flex flex-col items-center gap-3 text-center sm:flex-row sm:items-center sm:gap-4 sm:text-left">
                    <UpiQr link={upiLink} label={`UPI QR code to pay ${formatINR(due)} to ${invoice.by.name}`} />
                    <div>
                      <p className="font-semibold">Scan to pay {formatINR(due)}</p>
                      <p className="mt-1 text-[15px] text-muted-foreground">Google Pay, PhonePe, Paytm or any UPI app</p>
                      <p className="mt-2 text-[15px] break-all">
                        UPI ID: <span className="font-medium">{upi}</span>
                      </p>
                    </div>
                  </div>
                )}
                {bank && (
                  <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[15px] sm:border-l sm:border-border sm:pl-5">
                    <dt className="col-span-2 mb-1 font-semibold">Bank transfer</dt>
                    <dt className="text-muted-foreground">Name</dt>
                    <dd className="font-medium">{bank.holder}</dd>
                    {bank.bank && (
                      <>
                        <dt className="text-muted-foreground">Bank</dt>
                        <dd className="font-medium">{bank.bank}</dd>
                      </>
                    )}
                    <dt className="text-muted-foreground">Account no.</dt>
                    <dd className="font-medium break-all">{bank.account}</dd>
                    <dt className="text-muted-foreground">IFSC</dt>
                    <dd className="font-medium">{bank.ifsc}</dd>
                  </dl>
                )}
              </div>
            </section>
          )}

          <p className="mt-5 text-[14px] text-muted-foreground">
            Place of supply: {stateName(to.state)}.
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
        <Button variant="outline" size="lg" className="flex-1" onClick={() => window.print()}>
          <Download aria-hidden="true" />
          PDF
        </Button>
        <Button size="lg" className="flex-[2]" onClick={share}>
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

function PartyBlock({ heading, party }: { heading: string; party: Party }) {
  return (
    <div className="rounded-xl bg-muted/60 p-4 print:bg-transparent print:p-0">
      <p className="text-[14px] font-semibold text-primary">{heading}</p>
      <p className="mt-1 text-lg font-semibold break-words">{party.name}</p>
      {party.address && <p className="whitespace-pre-line text-muted-foreground">{party.address}</p>}
      <p className="text-muted-foreground">{stateName(party.state)}, India</p>
      {party.gstin ? (
        <p className="mt-1 text-[15px]">GSTIN: {party.gstin}</p>
      ) : (
        party.registered === false && <p className="mt-1 text-[15px]">GSTIN: Unregistered</p>
      )}
      {party.pan && <p className="text-[15px]">PAN: {party.pan}</p>}
    </div>
  );
}
