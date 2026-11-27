"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";

/** A real, scannable UPI QR code for the given payment link. */
export function UpiQr({ link, label }: { link: string; label: string }) {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(link, { margin: 1, width: 480, errorCorrectionLevel: "M", color: { dark: "#0f1b1e", light: "#ffffff" } })
      .then((url) => {
        if (!cancelled) setSrc(url);
      })
      .catch(() => {
        if (!cancelled) setSrc(null);
      });
    return () => {
      cancelled = true;
    };
  }, [link]);

  return (
    <div className="size-40 shrink-0 rounded-xl border border-border bg-white p-2">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={label} className="size-full" />
      ) : (
        <div className="size-full animate-pulse rounded-lg bg-muted" aria-hidden="true" />
      )}
    </div>
  );
}
