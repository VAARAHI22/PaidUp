// Builds a shareable "Pay with UPI" image: amount, payee, QR code and UPI ID.
import QRCode from "qrcode";

const TEAL = "#0b5563";
const INK = "#0f1b1e";
const MUTED = "#4f5a5c";

function fit(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(`${t}…`).width > maxWidth) t = t.slice(0, -1);
  return `${t}…`;
}

export async function makeUpiQrImage(opts: {
  link: string;
  payeeName: string;
  amountText: string;
  upi: string;
  invoiceNo: string;
}): Promise<Blob> {
  const W = 720;
  const H = 980;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported");
  const font = (weight: number, size: number) => `${weight} ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);

  // Header band
  ctx.fillStyle = TEAL;
  ctx.fillRect(0, 0, W, 170);
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.font = font(700, 56);
  ctx.fillText(fit(ctx, `Pay ${opts.amountText}`, W - 80), W / 2, 85);
  ctx.font = font(500, 30);
  ctx.fillText(fit(ctx, `to ${opts.payeeName}`, W - 80), W / 2, 135);

  // QR code
  const qrCanvas = document.createElement("canvas");
  await QRCode.toCanvas(qrCanvas, opts.link, {
    width: 520,
    margin: 1,
    errorCorrectionLevel: "M",
    color: { dark: INK, light: "#ffffff" },
  });
  ctx.drawImage(qrCanvas, (W - 520) / 2, 210, 520, 520);

  // Footer text
  ctx.fillStyle = MUTED;
  ctx.font = font(500, 28);
  ctx.fillText("Scan with Google Pay, PhonePe, Paytm or any UPI app", W / 2, 790, W - 60);
  ctx.fillStyle = INK;
  ctx.font = font(700, 32);
  ctx.fillText(fit(ctx, `UPI ID: ${opts.upi}`, W - 80), W / 2, 845);
  ctx.fillStyle = MUTED;
  ctx.font = font(500, 26);
  ctx.fillText(`Invoice ${opts.invoiceNo}`, W / 2, 895);
  ctx.font = font(500, 22);
  ctx.fillText("Made with PaidUp", W / 2, 945);

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Couldn't create image"))), "image/png")
  );
}
