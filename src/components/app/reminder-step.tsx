"use client";

import { useEffect, useState } from "react";
import { Copy, Download, Mail, MessageCircle, QrCode, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatINR } from "@/lib/gst";
import { payPageLink, upiPayLink } from "@/lib/payment";
import { makeUpiQrImage } from "@/lib/qr-image";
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
import { UpiQr } from "./upi-qr";

export function ReminderStep({
  invoice,
  totalPaise,
  receivedPaise = 0,
  onSent,
}: {
  invoice: InvoiceDraft;
  totalPaise: number; // amount still owed
  receivedPaise?: number;
  onSent?: (tone: Tone) => void;
}) {
  const [today] = useState(() => isoDate(new Date()));
  const [tone, setTone] = useState<Tone>(() => suggestTone(today, invoice.due));
  const [lang, setLang] = useState<ReminderLang>(invoice.lang === "hi" ? "hi" : "en");
  const [edited, setEdited] = useState<string | null>(null);
  const [phone, setPhone] = useState("");
  const [status, setStatus] = useState("");
  const [qrFile, setQrFile] = useState<File | null>(null);

  const upi = invoice.payment.upi;
  const [origin] = useState(() => window.location.origin);
  const payLink = upi
    ? payPageLink(origin, { upi, payeeName: invoice.by.name, paise: totalPaise, invoiceNo: invoice.number })
    : "";
  const isLocal = /localhost|127\.0\.0\.1|192\.168\.|^https?:\/\/10\./.test(origin);
  const upiLink = upi
    ? upiPayLink({ upi, payeeName: invoice.by.name, paise: totalPaise, note: `${invoice.title} ${invoice.number}` })
    : "";

  const generated = writeReminder(tone, lang, {
    clientName: invoice.to?.name ?? "",
    senderName: invoice.by.name,
    invoiceNo: invoice.number,
    amount: formatINR(totalPaise),
    received: receivedPaise > 0 ? formatINR(receivedPaise) : undefined,
    dueDate: displayDate(invoice.due),
    daysOverdue: invoice.due ? daysBetween(invoice.due, today) : 0,
    upi: invoice.payment.upi,
    hasBank: Boolean(invoice.payment.bank),
    payLink: payLink || undefined,
  });

  // Prepare the QR image ahead of time so sharing opens instantly when tapped.
  useEffect(() => {
    if (!upi || !upiLink) return;
    let cancelled = false;
    makeUpiQrImage({
      link: upiLink,
      payeeName: invoice.by.name,
      amountText: formatINR(totalPaise),
      upi,
      invoiceNo: invoice.number,
    })
      .then((blob) => {
        if (!cancelled) setQrFile(new File([blob], `PaidUp-${invoice.number}-UPI-QR.png`, { type: "image/png" }));
      })
      .catch(() => {
        if (!cancelled) setQrFile(null);
      });
    return () => {
      cancelled = true;
    };
  }, [upi, upiLink, invoice.by.name, invoice.number, totalPaise]);

  const message = edited ?? generated;
  const phoneOk = phone === "" || /^[6-9][0-9]{9}$/.test(phone);
  const subject = `Payment reminder: ${invoice.title} ${invoice.number}`;

  function sendWhatsApp() {
    const to = phone && phoneOk ? `91${phone}` : "";
    window.open(`https://wa.me/${to}?text=${encodeURIComponent(message)}`, "_blank", "noopener");
    onSent?.(tone);
    setStatus("Reminder opened in WhatsApp. It's noted in Payments.");
  }

  function sendEmail() {
    window.location.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
    onSent?.(tone);
  }

  function saveQr() {
    if (!qrFile) return;
    const url = URL.createObjectURL(qrFile);
    const a = document.createElement("a");
    a.href = url;
    a.download = qrFile.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function shareWithQr() {
    if (!qrFile) return;
    const data = { files: [qrFile], text: message, title: subject };
    try {
      if (navigator.canShare?.(data)) {
        await navigator.share(data);
        onSent?.(tone);
        setStatus("Reminder shared. It's noted in Payments.");
        return;
      }
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
    }
    // This device can't share images: save the QR and copy the message instead.
    saveQr();
    try {
      await navigator.clipboard.writeText(message);
      setStatus("QR image saved and message copied. Paste the message in WhatsApp and attach the image.");
    } catch {
      setStatus("QR image saved. Attach it to your message in WhatsApp.");
    }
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
            For {invoice.to?.name}, {invoice.number}, {receivedPaise > 0 ? "balance " : ""}
            {formatINR(totalPaise)}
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
          {upi && isLocal && (
            <p className="mt-1.5 text-[14px] text-muted-foreground">
              The pay link only opens on this computer until PaidUp is online. Once it&apos;s online, clients can tap it from
              anywhere.
            </p>
          )}
        </section>

        {upi ? (
          <section className="rounded-2xl border border-border bg-card p-4 sm:p-5">
            <div className="flex items-center gap-2">
              <QrCode className="size-5 text-primary" aria-hidden="true" />
              <h3 className="text-lg font-semibold">Payment QR code</h3>
            </div>
            <div className="mt-3 flex flex-col items-center gap-3 text-center sm:flex-row sm:text-left">
              <UpiQr link={upiLink} label={`UPI QR code to pay ${formatINR(totalPaise)} to ${invoice.by.name}`} />
              <p className="text-[15px] text-muted-foreground">
                Send this with your reminder. Your client scans it and {formatINR(totalPaise)} is filled in for them.
              </p>
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <Button onClick={shareWithQr} disabled={!qrFile || !message.trim()}>
                <Share2 aria-hidden="true" />
                Share message + QR
              </Button>
              <Button variant="outline" onClick={saveQr} disabled={!qrFile}>
                <Download aria-hidden="true" />
                Save QR image
              </Button>
            </div>
          </section>
        ) : (
          <p className="rounded-xl bg-muted/60 p-4 text-[15px] text-muted-foreground">
            Add your UPI ID on the invoice to include a payment QR code with reminders.
          </p>
        )}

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
