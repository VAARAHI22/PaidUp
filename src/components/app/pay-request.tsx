"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Copy, ShieldCheck, Smartphone } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { LogoMark } from "@/components/site/logo";
import { formatINR } from "@/lib/gst";
import { UPI_RE, upiPayLink } from "@/lib/payment";
import { cn } from "@/lib/utils";
import { UpiQr } from "./upi-qr";

/** Public page a client opens from a reminder: QR code + "Pay with UPI app". */
export function PayRequest() {
  const params = useSearchParams();
  const [copied, setCopied] = useState(false);

  const upi = (params.get("u") ?? "").trim();
  const name = (params.get("n") ?? "").trim().slice(0, 50);
  const invoiceNo = (params.get("i") ?? "").trim().slice(0, 30);
  const rupees = Number(params.get("a"));
  const valid = UPI_RE.test(upi) && Number.isFinite(rupees) && rupees > 0 && rupees < 10_000_000 && name.length > 0;
  const paise = Math.round(rupees * 100);
  const link = valid ? upiPayLink({ upi, payeeName: name, paise, note: invoiceNo ? `Invoice ${invoiceNo}` : "Payment" }) : "";

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-border">
        <div className="mx-auto flex h-14 max-w-lg items-center gap-2 px-4">
          <LogoMark />
          <span className="font-heading text-lg font-bold">PaidUp</span>
        </div>
      </header>
      <main className="mx-auto w-full max-w-lg flex-1 px-4 py-8">
        {!valid ? (
          <div className="rounded-2xl border border-border bg-card p-6 text-center">
            <h1 className="text-2xl font-bold">This payment link isn&apos;t complete</h1>
            <p className="mt-2 text-muted-foreground">Please ask the sender to share the link again.</p>
          </div>
        ) : (
          <div className="rounded-2xl border border-border bg-card p-6 text-center">
            <p className="text-[15px] font-medium text-primary">Payment request</p>
            <h1 className="mt-1 font-heading text-4xl font-bold">{formatINR(paise)}</h1>
            <p className="mt-1 text-lg">
              to <span className="font-semibold">{name}</span>
            </p>
            {invoiceNo && <p className="text-muted-foreground">for invoice {invoiceNo}</p>}

            <a href={link} className={cn(buttonVariants({ size: "lg" }), "mt-6 w-full")}>
              <Smartphone aria-hidden="true" />
              Pay with UPI app
            </a>
            <p className="mt-2 text-[14px] text-muted-foreground">Opens Google Pay, PhonePe, Paytm or your bank app.</p>

            <div className="mt-6 flex flex-col items-center gap-2 border-t border-border pt-6">
              <p className="font-medium">Or scan this QR code</p>
              <UpiQr link={link} label={`UPI QR code to pay ${formatINR(paise)} to ${name}`} />
            </div>

            <div className="mt-6 flex items-center justify-between gap-3 rounded-xl bg-muted/60 p-3 text-left">
              <div className="min-w-0">
                <p className="text-[14px] text-muted-foreground">UPI ID</p>
                <p className="font-medium break-all">{upi}</p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(upi);
                    setCopied(true);
                  } catch {
                    setCopied(false);
                  }
                }}
                className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-lg px-3 font-semibold text-primary hover:bg-brand-soft"
              >
                <Copy className="size-4" aria-hidden="true" />
                {copied ? "Copied" : "Copy"}
              </button>
            </div>

            <p className="mt-6 flex items-start gap-2 text-left text-[14px] text-muted-foreground">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
              Your UPI app will show who you&apos;re paying. Check the name matches before you pay. PaidUp never handles
              your money.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
