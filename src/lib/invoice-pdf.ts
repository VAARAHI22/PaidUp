// Turns the invoice on screen into a real A4 PDF file, right on the phone.
// It takes a picture of the invoice (so Hindi text, the QR code and the layout
// look exactly as on screen) and places it on A4 pages.

const A4_PX = 794; // A4 width at 96 dpi: text keeps a normal document size

export async function invoicePdf(node: HTMLElement, fileName: string): Promise<File> {
  const [{ toCanvas }, { jsPDF }] = await Promise.all([import("html-to-image"), import("jspdf")]);

  // Copy the invoice into a hidden A4-wide box, so the PDF isn't phone-shaped.
  const holder = document.createElement("div");
  holder.setAttribute("aria-hidden", "true");
  holder.style.cssText = `position:fixed;left:-20000px;top:0;width:${A4_PX}px;background:#ffffff;pointer-events:none;`;
  const copy = node.cloneNode(true) as HTMLElement;
  copy.style.width = `${A4_PX}px`;
  copy.style.maxWidth = "none";
  copy.style.margin = "0";
  copy.style.border = "0";
  copy.style.borderRadius = "0";
  copy.style.padding = "48px";
  copy.style.background = "#ffffff";
  // Use the wide (desktop) layout in the PDF: parties side by side, QR beside the payment details.
  copy.querySelectorAll<HTMLElement>('[data-pdf="two-cols"]').forEach((el) => {
    el.style.gridTemplateColumns = "1fr 1fr";
  });
  copy.querySelectorAll<HTMLElement>('[data-pdf="row"]').forEach((el) => {
    el.style.flexDirection = "row";
    el.style.alignItems = "flex-start";
  });
  copy.querySelectorAll<HTMLElement>('[data-pdf="qr-row"]').forEach((el) => {
    el.style.flexDirection = "row";
    el.style.alignItems = "center";
    el.style.textAlign = "left";
    el.style.gap = "16px";
  });
  holder.appendChild(copy);
  document.body.appendChild(holder);

  try {
    await document.fonts.ready;
    const opts = { pixelRatio: 2, backgroundColor: "#ffffff" };
    await toCanvas(copy, opts); // first pass loads fonts and images (needed on iPhone)
    const canvas = await toCanvas(copy, opts);

    const pdf = new jsPDF({ unit: "pt", format: "a4", compress: true });
    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();
    const pagePx = Math.floor((canvas.width * pageH) / pageW); // canvas pixels that fit on one page

    // A little too long for one page: shrink it to fit, so nothing (like the QR code) is cut in half.
    if (canvas.height > pagePx && canvas.height <= pagePx * 1.4) {
      const h = pageH;
      const w = (canvas.width * h) / canvas.height;
      pdf.addImage(canvas.toDataURL("image/jpeg", 0.92), "JPEG", (pageW - w) / 2, 0, w, h);
      return new File([pdf.output("blob")], fileName, { type: "application/pdf" });
    }

    for (let y = 0, page = 0; y < canvas.height; y += pagePx, page++) {
      const h = Math.min(pagePx, canvas.height - y);
      const slice = document.createElement("canvas");
      slice.width = canvas.width;
      slice.height = h;
      const ctx = slice.getContext("2d");
      if (!ctx) throw new Error("No canvas");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, slice.width, h);
      ctx.drawImage(canvas, 0, y, canvas.width, h, 0, 0, canvas.width, h);
      if (page > 0) pdf.addPage();
      pdf.addImage(slice.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, pageW, (h * pageW) / canvas.width);
    }

    return new File([pdf.output("blob")], fileName, { type: "application/pdf" });
  } finally {
    holder.remove();
  }
}

/** Save a file to the phone or computer. */
export function downloadFile(file: File) {
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
