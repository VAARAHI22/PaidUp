import { ImageResponse } from "next/og";

// The preview card shown when the PaidUp link is shared on WhatsApp, LinkedIn, etc.
export const alt = "PaidUp: from voice note to getting paid";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "#0F1B1E", color: "#F7F5F0" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ width: 72, height: 72, borderRadius: 16, background: "#0B5563", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none">
              <path d="M5 12.5l4.5 4.5L19 7.5" stroke="#ffffff" strokeWidth="2.75" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div style={{ fontSize: 44, fontWeight: 700 }}>PaidUp</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>From voice note to getting paid.</div>
          <div style={{ fontSize: 34, color: "rgba(247,245,240,0.75)" }}>GST-correct quotes, UPI QR invoices and polite reminders for Indian freelancers.</div>
        </div>
        <div style={{ display: "flex", height: 10, width: 220, borderRadius: 5, background: "#F6B24A" }} />
      </div>
    ),
    size
  );
}
