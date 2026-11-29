// Labels printed on quotes and invoices, in English or Hindi.
// (The app's own screens stay in English; only the documents your client sees change.)

export type DocLang = "en" | "hi";

const en = {
  quote: "Quote",
  invoice: "Invoice",
  preparedFor: "Prepared for",
  validFor: "Valid for 15 days.",
  item: "Item",
  amount: "Amount",
  totalBefore: "Total amount before tax",
  totalAfter: "Total amount after tax",
  roundOff: "Round off",
  invoiceNo: "Invoice No",
  invoiceDate: "Invoice Date",
  dueDate: "Due Date",
  due: "due",
  billedBy: "Billed By",
  billedTo: "Billed To",
  placeOfSupply: "Place of supply",
  howToPay: "How to pay",
  scanToPay: "Scan to pay",
  anyUpiApp: "Google Pay, PhonePe, Paytm or any UPI app",
  upiId: "UPI ID",
  bankTransfer: "Bank transfer",
  name: "Name",
  bank: "Bank",
  accountNo: "Account no.",
  received: "Received",
  balanceDue: "Balance due",
  unregistered: "Unregistered",
  india: "India",
  noGst: "No GST",
  gst: "GST",
  thanks: "Thank you for your business. Made with PaidUp.",
  quoteFooter: "Valid for 15 days. Made with PaidUp.",
  for: "for",
  from: "from",
  to: "To",
  date: "Date",
};

const hi: typeof en = {
  quote: "कोटेशन",
  invoice: "इनवॉइस",
  preparedFor: "इनके लिए",
  validFor: "15 दिनों के लिए मान्य।",
  item: "विवरण",
  amount: "राशि",
  totalBefore: "कर से पहले कुल राशि",
  totalAfter: "कर के बाद कुल राशि",
  roundOff: "राउंड ऑफ़",
  invoiceNo: "इनवॉइस नंबर",
  invoiceDate: "इनवॉइस तिथि",
  dueDate: "देय तिथि",
  due: "देय",
  billedBy: "बिल देने वाला",
  billedTo: "बिल पाने वाला",
  placeOfSupply: "आपूर्ति का स्थान",
  howToPay: "भुगतान कैसे करें",
  scanToPay: "भुगतान के लिए स्कैन करें",
  anyUpiApp: "Google Pay, PhonePe, Paytm या कोई भी UPI ऐप",
  upiId: "UPI ID",
  bankTransfer: "बैंक ट्रांसफ़र",
  name: "नाम",
  bank: "बैंक",
  accountNo: "खाता संख्या",
  received: "प्राप्त राशि",
  balanceDue: "बकाया राशि",
  unregistered: "अपंजीकृत",
  india: "भारत",
  noGst: "GST नहीं",
  gst: "GST",
  thanks: "आपके व्यवसाय के लिए धन्यवाद। PaidUp से बनाया गया।",
  quoteFooter: "15 दिनों के लिए मान्य। PaidUp से बनाया गया।",
  for: "के लिए",
  from: "की ओर से",
  to: "प्रति",
  date: "तिथि",
};

export function docLabels(lang: DocLang | undefined) {
  return lang === "hi" ? hi : en;
}

/** "CGST 9% on ₹25,000" -> "CGST 9% (₹25,000 पर)" in Hindi; unchanged in English. */
export function taxLabel(label: string, lang: DocLang | undefined): string {
  if (lang !== "hi") return label;
  return label.replace(/^(.+?) on (₹.+)$/, "$1 ($2 पर)");
}

/** Item GST note in the document's language ("No GST" / "GST नहीं", "5% GST"). */
export function gstNoteIn(note: string, lang: DocLang | undefined): string {
  if (lang !== "hi" || !note) return note;
  return note === "No GST" ? hi.noGst : note;
}

/** "2026-11-29" -> "29 Nov 2026" or "29 नव॰ 2026". */
export function docDate(iso: string, lang: DocLang | undefined): string {
  if (!iso) return "";
  return new Date(`${iso}T00:00:00`).toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/**
 * For an item the user priced "with GST": the price including GST, e.g. "Price incl. GST: ₹24,000".
 * Worked out from the amount before GST and the item's rate, so it stays right if either is edited.
 */
export function inclGstNote(
  item: { amount: string; gross?: number },
  rate: number,
  lang: DocLang | undefined,
  formatINR: (paise: number) => string,
  toPaise: (s: string) => number
): string {
  if (!item.gross || rate <= 0) return "";
  const paise = Math.round((toPaise(item.amount) * (100 + rate)) / 100);
  if (paise <= 0) return "";
  return lang === "hi" ? `GST सहित कीमत: ${formatINR(paise)}` : `Price incl. GST: ${formatINR(paise)}`;
}
