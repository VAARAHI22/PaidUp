"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Tab = {
  id: string;
  label: string;
  title: string;
  body: string;
  points: string[];
};

const tabs: Tab[] = [
  {
    id: "quotes",
    label: "Quotes",
    title: "Quotes in a minute",
    body: "Describe the job by voice or text. PaidUp writes the line items, adds GST and gives you a clean quote to share on WhatsApp.",
    points: ["English or Hindi", "Line items written for you", "Share on WhatsApp"],
  },
  {
    id: "invoices",
    label: "Invoices",
    title: "One tap from quote to invoice",
    body: "When your client agrees, one tap turns the quote into an invoice with your details, their details and a due date already filled in.",
    points: ["Auto invoice numbers", "Due dates and terms", "Download as PDF"],
  },
  {
    id: "gst",
    label: "GST",
    title: "GST worked out for you",
    body: "PaidUp picks CGST and SGST for clients in your state, and IGST for clients in other states, at the rate you choose.",
    points: ["CGST, SGST and IGST", "Registered or unregistered clients", "Rounded to the nearest rupee"],
  },
  {
    id: "upi",
    label: "UPI",
    title: "A UPI QR code on every invoice",
    body: "Your client scans the code with any UPI app and the exact amount is filled in. No bank details to type, no mistakes.",
    points: ["Any UPI app", "Amount pre-filled", "Invoice number as note"],
  },
  {
    id: "reminders",
    label: "Reminders",
    title: "Polite reminders, sent for you",
    body: "PaidUp writes friendly follow-ups and keeps track of who still owes you, so chasing payments is never awkward.",
    points: ["Gentle, firm or final tone", "WhatsApp or email", "Tracks part payments"],
  },
];

export function FeatureTabs() {
  const [active, setActive] = useState(tabs[0].id);
  const tab = tabs.find((t) => t.id === active) ?? tabs[0];

  return (
    <div>
      <div role="tablist" aria-label="PaidUp features" className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={t.id === active}
            aria-controls="feature-panel"
            onClick={() => setActive(t.id)}
            className={cn(
              "h-11 rounded-full border px-4 text-[15px] font-medium transition-colors",
              t.id === active
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-foreground hover:bg-brand-soft"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div
        id="feature-panel"
        role="tabpanel"
        aria-labelledby={`tab-${tab.id}`}
        className="mt-6 grid gap-8 rounded-2xl border border-border bg-card p-6 sm:p-8 lg:grid-cols-2 lg:items-center lg:gap-12 lg:p-12"
      >
        <div>
          <h3 className="text-2xl font-bold sm:text-3xl">{tab.title}</h3>
          <p className="mt-3 leading-relaxed text-muted-foreground">{tab.body}</p>
          <ul className="mt-5 space-y-3">
            {tab.points.map((p) => (
              <li key={p} className="flex items-center gap-3">
                <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-soft text-primary">
                  <Check className="size-4" aria-hidden="true" />
                </span>
                {p}
              </li>
            ))}
          </ul>
          <Link href="/app" className={cn(buttonVariants(), "mt-7 w-full sm:w-auto")}>
            Try it free
            <ArrowRight aria-hidden="true" />
          </Link>
        </div>
        <FeatureVisual id={tab.id} />
      </div>
    </div>
  );
}

/* ---------- Simple illustrations for each tab ---------- */

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-4 py-2.5",
        strong && "border-t border-border pt-3 font-semibold"
      )}
    >
      <span className={strong ? "" : "text-muted-foreground"}>{label}</span>
      <span>{value}</span>
    </div>
  );
}

function DocCard({ title, tag, children }: { title: string; tag: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-background p-5 text-[15px] sm:p-6">
      <div className="mb-3 flex items-center justify-between gap-3">
        <span className="font-heading text-base font-semibold">{title}</span>
        <span className="rounded-full bg-brand-soft px-2.5 py-1 text-[13px] font-medium text-primary">
          {tag}
        </span>
      </div>
      {children}
    </div>
  );
}

// Decorative QR-style pattern (not a real QR code).
const QR = ["1110111", "1010101", "1110111", "0001000", "1101011", "0110110", "1011101"];

export function QrPattern({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("grid grid-cols-7 gap-0.5 rounded-lg border border-border bg-card p-2", className)}
    >
      {QR.join("").split("").map((c, i) => (
        <span
          key={i}
          className={cn("aspect-square rounded-[2px]", c === "1" ? "bg-foreground" : "bg-transparent")}
        />
      ))}
    </div>
  );
}

function FeatureVisual({ id }: { id: string }) {
  if (id === "reminders") {
    return (
      <div className="space-y-3 rounded-xl border border-border bg-background p-5 text-[15px] sm:p-6">
        <p className="text-[13px] font-medium text-muted-foreground">Reminder, 2 days before due date</p>
        <div className="rounded-xl rounded-tl-sm bg-brand-soft p-4 leading-relaxed">
          Hi Priya, a gentle reminder that invoice INV-031 for ₹23,600 is due this Friday. You can pay by
          scanning the UPI QR on the invoice. Thank you!
        </div>
        <p className="text-[13px] text-muted-foreground">Sent on WhatsApp</p>
      </div>
    );
  }
  if (id === "upi") {
    return (
      <DocCard title="Invoice INV-031" tag="Due Friday">
        <div className="flex items-center gap-5">
          <QrPattern className="w-28 shrink-0" />
          <div>
            <p className="text-muted-foreground">Scan to pay</p>
            <p className="font-heading text-2xl font-bold">₹23,600</p>
            <p className="mt-1 text-muted-foreground">Any UPI app</p>
          </div>
        </div>
      </DocCard>
    );
  }
  if (id === "gst") {
    return (
      <DocCard title="Tax summary" tag="Same state">
        <Row label="Taxable value" value="₹20,000" />
        <Row label="CGST 9%" value="₹1,800" />
        <Row label="SGST 9%" value="₹1,800" />
        <Row label="Total" value="₹23,600" strong />
      </DocCard>
    );
  }
  const isInvoice = id === "invoices";
  return (
    <DocCard title={isInvoice ? "Invoice INV-031" : "Quote Q-014"} tag={isInvoice ? "Due in 7 days" : "Draft"}>
      <Row label="Logo design" value="₹12,000" />
      <Row label="Brand guide" value="₹8,000" />
      <Row label="GST 18%" value="₹3,600" />
      <Row label="Total" value="₹23,600" strong />
    </DocCard>
  );
}
