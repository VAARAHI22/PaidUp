"use client";

import { useState } from "react";
import { Download, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { calculateTotals, formatINR, toPaise, type GstRate, type LineItem } from "@/lib/gst";
import { stateName, type Party } from "@/lib/india";
import { displayDate } from "@/lib/storage";
import { BottomBar } from "./app-shell";
import { invoiceTax, type InvoiceDraft } from "./invoice-step";

export function InvoicePreviewStep({
  invoice,
  items,
  rate,
  onNew,
}: {
  invoice: InvoiceDraft;
  items: LineItem[];
  rate: GstRate;
  onNew: () => void;
}) {
  const [status, setStatus] = useState("");
  const tax = invoiceTax(invoice, rate);
  const totals = calculateTotals(items, tax.rate, tax.sameState);
  const lines = items.filter((i) => toPaise(i.amount) > 0);
  const to = invoice.to!;

  async function share() {
    const text = [
      `${invoice.title} ${invoice.number} from ${invoice.by.name}`,
      `To: ${to.name}`,
      `Date: ${displayDate(invoice.date)}${invoice.due ? `, due ${displayDate(invoice.due)}` : ""}`,
      "",
      ...lines.map((i) => `${i.description || "Item"}: ${formatINR(toPaise(i.amount))}`),
      ...totals.taxes.map((t) => `${t.label}: ${formatINR(t.paise)}`),
      `Total: ${formatINR(totals.total)}`,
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
          <header className="flex flex-col-reverse gap-4 border-b border-border pb-5 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-3xl font-bold">{invoice.title}</h2>
              {invoice.subtitle && <p className="mt-1 text-muted-foreground">{invoice.subtitle}</p>}
              <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[15px]">
                <Meta label="Invoice No" value={invoice.number} />
                {invoice.po && <Meta label="PO Number" value={invoice.po} />}
                <Meta label="Invoice Date" value={displayDate(invoice.date)} />
                {invoice.due && <Meta label="Due Date" value={displayDate(invoice.due)} />}
                {invoice.custom
                  .filter((f) => f.label.trim() && f.value.trim())
                  .map((f) => (
                    <Meta key={f.id} label={f.label} value={f.value} />
                  ))}
              </dl>
            </div>
            {invoice.logo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={invoice.logo} alt={`${invoice.by.name} logo`} className="max-h-20 max-w-40 object-contain" />
            )}
          </header>

          <div className="grid gap-4 py-5 sm:grid-cols-2">
            <PartyBlock heading="Billed By" party={invoice.by} />
            <PartyBlock heading="Billed To" party={to} />
            {invoice.shipping && <PartyBlock heading="Shipped To" party={invoice.ship} />}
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
                  <td className="py-3 pr-4">{i.description || "Item"}</td>
                  <td className="py-3 text-right whitespace-nowrap">{formatINR(toPaise(i.amount))}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="ml-auto max-w-xs pt-3">
            <div className="flex justify-between py-1 text-muted-foreground">
              <span>Subtotal</span>
              <span>{formatINR(totals.subtotal)}</span>
            </div>
            {totals.taxes.map((t) => (
              <div key={t.label} className="flex justify-between py-1 text-muted-foreground">
                <span>{t.label}</span>
                <span>{formatINR(t.paise)}</span>
              </div>
            ))}
            <div className="mt-2 flex items-center justify-between rounded-xl bg-brand-soft px-4 py-3">
              <span className="font-semibold">Total</span>
              <span className="font-heading text-2xl font-bold text-primary">{formatINR(totals.total)}</span>
            </div>
          </div>

          <p className="mt-5 text-[14px] text-muted-foreground">
            Place of supply: {stateName(to.state)}.
            {!tax.registered && " Supplier is not registered under GST."}
          </p>
        </article>

        <div className="print:hidden">
          <p className="mt-4 min-h-6 text-center text-[15px] text-primary" aria-live="polite">
            {status}
          </p>
          <Button variant="ghost" className="w-full" onClick={onNew}>
            Start a new quote
          </Button>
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
      {party.gstin && <p className="mt-1 text-[15px]">GSTIN: {party.gstin}</p>}
      {party.pan && <p className="text-[15px]">PAN: {party.pan}</p>}
    </div>
  );
}
