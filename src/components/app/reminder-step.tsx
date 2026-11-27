"use client";

import { useState } from "react";
import { Copy, Mail, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatINR } from "@/lib/gst";
import {
  TONES,
  daysBetween,
  suggestTone,
  writeReminder,
  type ReminderLang,
  type Tone,
} from "@/lib/reminders";
import { displayDate, isoDate } from "@/lib/storage";
import { cn } from "@/lib/utils";
import { BottomBar } from "./app-shell";
import type { InvoiceDraft } from "./invoice-step";

export function ReminderStep({ invoice, totalPaise }: { invoice: InvoiceDraft; totalPaise: number }) {
  const [today] = useState(() => isoDate(new Date()));
  const [tone, setTone] = useState<Tone>(() => suggestTone(today, invoice.due));
  const [lang, setLang] = useState<ReminderLang>("en");
  const [edited, setEdited] = useState<string | null>(null);
  const [phone, setPhone] = useState("");
  const [status, setStatus] = useState("");

  const generated = writeReminder(tone, lang, {
    clientName: invoice.to?.name ?? "",
    senderName: invoice.by.name,
    invoiceNo: invoice.number,
    amount: formatINR(totalPaise),
    dueDate: displayDate(invoice.due),
    daysOverdue: invoice.due ? daysBetween(invoice.due, today) : 0,
    upi: invoice.payment.upi,
    hasBank: Boolean(invoice.payment.bank),
  });
  const message = edited ?? generated;
  const phoneOk = phone === "" || /^[6-9][0-9]{9}$/.test(phone);
  const subject = `Payment reminder: ${invoice.title} ${invoice.number}`;

  function sendWhatsApp() {
    const to = phone && phoneOk ? `91${phone}` : "";
    window.open(`https://wa.me/${to}?text=${encodeURIComponent(message)}`, "_blank", "noopener");
  }

  function sendEmail() {
    window.location.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(message);
      setStatus("Reminder copied. Paste it anywhere.");
    } catch {
      setStatus("Couldn't copy. Please select the text and copy it.");
    }
  }

  return (
    <>
      <main className="mx-auto w-full max-w-lg flex-1 space-y-6 px-4 pt-6 pb-32">
        <div>
          <h2 className="text-2xl font-bold">Payment reminder</h2>
          <p className="mt-1.5 text-muted-foreground">
            For {invoice.to?.name}, {invoice.number}, {formatINR(totalPaise)}
            {invoice.due ? `, due ${displayDate(invoice.due)}` : ""}.
          </p>
        </div>

        <section>
          <h3 className="text-lg font-semibold">Tone</h3>
          <div className="mt-3 grid grid-cols-3 gap-2" role="group" aria-label="Reminder tone">
            {TONES.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={tone === t.id}
                onClick={() => {
                  setTone(t.id);
                  setEdited(null);
                }}
                className={cn(
                  "flex min-h-16 flex-col items-center justify-center rounded-xl border px-2 py-2 transition-colors",
                  tone === t.id
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card hover:bg-brand-soft"
                )}
              >
                <span className="font-semibold">{t.label}</span>
                <span className={cn("text-[13px] leading-tight", tone === t.id ? "opacity-85" : "text-muted-foreground")}>
                  {t.when}
                </span>
              </button>
            ))}
          </div>
        </section>

        <section>
          <h3 className="text-lg font-semibold">Language</h3>
          <div className="mt-3 flex gap-2" role="group" aria-label="Reminder language">
            {(
              [
                ["en", "English"],
                ["hi", "हिन्दी"],
              ] as const
            ).map(([code, label]) => (
              <button
                key={code}
                type="button"
                aria-pressed={lang === code}
                onClick={() => {
                  setLang(code);
                  setEdited(null);
                }}
                className={cn(
                  "h-11 rounded-full border px-5 font-medium transition-colors",
                  lang === code
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card hover:bg-brand-soft"
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </section>

        <section>
          <div className="flex items-end justify-between gap-3">
            <Label htmlFor="reminder-text" className="text-lg font-semibold">
              Message
            </Label>
            {edited !== null && (
              <button
                type="button"
                onClick={() => setEdited(null)}
                className="h-11 rounded-lg px-2 text-[15px] font-semibold text-primary hover:bg-brand-soft"
              >
                Reset
              </button>
            )}
          </div>
          <Textarea
            id="reminder-text"
            className="mt-2 min-h-56"
            value={message}
            onChange={(e) => setEdited(e.target.value)}
          />
          <p className="mt-1.5 text-[14px] text-muted-foreground">You can change any words before sending.</p>
        </section>

        <section>
          <Label htmlFor="client-phone">Client&apos;s WhatsApp number (optional)</Label>
          <div className="relative mt-2">
            <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted-foreground">+91</span>
            <Input
              id="client-phone"
              inputMode="tel"
              autoComplete="off"
              className="pl-12"
              value={phone}
              aria-invalid={!phoneOk || undefined}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
              placeholder="10-digit mobile number"
            />
          </div>
          <p className={cn("mt-1.5 text-[14px]", phoneOk ? "text-muted-foreground" : "text-destructive")}>
            {phoneOk
              ? "Leave empty to choose the contact inside WhatsApp."
              : "Enter a 10-digit Indian mobile number starting with 6, 7, 8 or 9."}
          </p>
        </section>

        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={sendEmail}>
            <Mail aria-hidden="true" />
            Email
          </Button>
          <Button variant="outline" onClick={copy}>
            <Copy aria-hidden="true" />
            Copy
          </Button>
        </div>
        <p className="min-h-6 text-center text-[15px] text-primary" aria-live="polite">
          {status}
        </p>
      </main>

      <BottomBar>
        <Button size="lg" className="w-full" disabled={!phoneOk || !message.trim()} onClick={sendWhatsApp}>
          <MessageCircle aria-hidden="true" />
          Send on WhatsApp
        </Button>
      </BottomBar>
    </>
  );
}
