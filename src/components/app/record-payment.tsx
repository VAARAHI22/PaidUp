"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatINR, toPaise } from "@/lib/gst";
import { balanceOf, paidOf, type PaymentMethod, type SavedInvoice } from "@/lib/invoices";
import { displayDate, isoDate } from "@/lib/storage";
import { cn } from "@/lib/utils";
import { BottomBar } from "./app-shell";

const METHODS: PaymentMethod[] = ["UPI", "Bank", "Cash", "Other"];

/** Record money received against an invoice (full or part payment). */
export function RecordPayment({
  inv,
  onSave,
}: {
  inv: SavedInvoice;
  onSave: (amountPaise: number, date: string, method?: PaymentMethod) => void;
}) {
  const balance = balanceOf(inv);
  const [amount, setAmount] = useState(() => String(balance / 100));
  const [today] = useState(() => isoDate(new Date()));
  const [date, setDate] = useState(today);
  const invoiceDate = inv.invoice.date;
  const [method, setMethod] = useState<PaymentMethod | undefined>("UPI");
  const [tried, setTried] = useState(false);

  const paise = toPaise(amount);
  const problem =
    paise <= 0
      ? "Enter the amount received."
      : paise > balance
        ? `That's more than the balance of ${formatINR(balance)}.`
        : !date
          ? "Choose the date."
          : invoiceDate && date < invoiceDate
            ? `The payment date can't be before the invoice date (${displayDate(invoiceDate)}).`
            : date > today
              ? "The payment date can't be in the future."
              : null;
  const after = Math.max(0, balance - paise);

  return (
    <>
      <main className="mx-auto w-full max-w-lg flex-1 space-y-6 px-4 pt-6 pb-32">
        <div>
          <h2 className="text-2xl font-bold">Record a payment</h2>
          <p className="mt-1.5 text-muted-foreground">
            {inv.invoice.to?.name}, {inv.invoice.number}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2 rounded-2xl border border-border bg-card p-4 text-center">
          <div>
            <p className="text-[13px] text-muted-foreground">Invoice total</p>
            <p className="font-semibold">{formatINR(inv.totalPaise)}</p>
          </div>
          <div>
            <p className="text-[13px] text-muted-foreground">Received</p>
            <p className="font-semibold">{formatINR(paidOf(inv))}</p>
          </div>
          <div>
            <p className="text-[13px] text-muted-foreground">Balance</p>
            <p className="font-semibold text-primary">{formatINR(balance)}</p>
          </div>
        </div>

        <section>
          <Label htmlFor="pay-amount">Amount received *</Label>
          <div className="relative mt-2">
            <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted-foreground">₹</span>
            <Input
              id="pay-amount"
              inputMode="decimal"
              className="pl-8 text-lg font-semibold"
              value={amount}
              aria-invalid={(tried && !!problem) || undefined}
              onChange={(e) => setAmount(e.target.value.replace(/[^0-9.,]/g, ""))}
            />
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {[
              ["Full balance", balance],
              ["Half", Math.round(balance / 2 / 100) * 100],
            ].map(([label, v]) => (
              <button
                key={label as string}
                type="button"
                onClick={() => setAmount(String((v as number) / 100))}
                className="h-11 rounded-full border border-border bg-card px-4 text-[15px] font-medium hover:bg-brand-soft"
              >
                {label} ({formatINR(v as number)})
              </button>
            ))}
          </div>
          {paise > 0 && paise <= balance && (
            <p className="mt-2 text-[15px] text-muted-foreground">
              {after === 0 ? "This settles the invoice in full." : `${formatINR(after)} will still be due after this.`}
            </p>
          )}
        </section>

        <section>
          <Label htmlFor="pay-date">Date received *</Label>
          <Input
            id="pay-date"
            type="date"
            className="mt-2"
            value={date}
            min={invoiceDate || undefined}
            max={today}
            aria-invalid={(tried && !!problem && problem.includes("date")) || undefined}
            onChange={(e) => setDate(e.target.value)}
          />
          <p className="mt-1.5 text-[14px] text-muted-foreground">
            Between the invoice date ({displayDate(invoiceDate)}) and today.
          </p>
        </section>

        <section>
          <p className="text-[15px] font-medium">How was it paid?</p>
          <div className="mt-2 grid grid-cols-4 gap-2" role="group" aria-label="Payment method">
            {METHODS.map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={method === m}
                onClick={() => setMethod(method === m ? undefined : m)}
                className={cn(
                  "h-11 rounded-lg border font-medium transition-colors",
                  method === m ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-brand-soft"
                )}
              >
                {m}
              </button>
            ))}
          </div>
        </section>

        {tried && problem && (
          <p role="alert" className="rounded-lg bg-destructive/5 p-3 text-[15px] text-destructive">
            {problem}
          </p>
        )}
      </main>

      <BottomBar>
        <Button
          size="lg"
          className="w-full"
          onClick={() => {
            setTried(true);
            if (!problem) onSave(paise, date, method);
          }}
        >
          <Check aria-hidden="true" />
          Record {paise > 0 ? formatINR(paise) : "payment"}
        </Button>
      </BottomBar>
    </>
  );
}
