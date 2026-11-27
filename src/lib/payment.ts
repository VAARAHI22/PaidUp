// Bank account and UPI details for getting paid.

export type BankDetails = {
  holder: string; // account holder name
  bank: string; // bank name (optional)
  account: string; // account number
  ifsc: string;
};

export type PaymentDetails = {
  bank: BankDetails | null;
  upi: string | null; // e.g. "name@okhdfcbank"
};

export const emptyPayment = (): PaymentDetails => ({ bank: null, upi: null });

export const IFSC_RE = /^[A-Z]{4}0[A-Z0-9]{6}$/;
export const ACCOUNT_RE = /^[0-9]{9,18}$/;
export const UPI_RE = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9.-]{1,63}$/;

/** What's wrong with bank details (empty list = all good). */
export function bankProblems(b: BankDetails, confirmAccount: string): string[] {
  const out: string[] = [];
  if (!b.holder.trim()) out.push("Enter the account holder's name.");
  if (!ACCOUNT_RE.test(b.account)) out.push("Account number should be 9 to 18 digits.");
  else if (confirmAccount !== b.account) out.push("The two account numbers don't match.");
  if (!IFSC_RE.test(b.ifsc)) out.push("IFSC should look like HDFC0001234 (11 characters).");
  return out;
}

/** Web link to PaidUp's pay page, which shows the QR code and a "Pay with UPI app" button. */
export function payPageLink(
  origin: string,
  { upi, payeeName, paise, invoiceNo }: { upi: string; payeeName: string; paise: number; invoiceNo: string }
): string {
  const q = new URLSearchParams({ u: upi, n: payeeName.slice(0, 50), a: (paise / 100).toFixed(2), i: invoiceNo.slice(0, 30) });
  return `${origin}/pay?${q.toString()}`;
}

/**
 * Link that UPI apps open when the QR is scanned, with the amount filled in.
 * Format follows the NPCI UPI linking spec: upi://pay?pa=...&pn=...&am=...&cu=INR&tn=...
 */
export function upiPayLink({
  upi,
  payeeName,
  paise,
  note,
}: {
  upi: string;
  payeeName: string;
  paise: number;
  note: string;
}): string {
  const params: [string, string][] = [
    ["pa", upi], // checked by UPI_RE, safe as-is
    ["pn", encodeURIComponent(payeeName.slice(0, 50))],
    ["am", (paise / 100).toFixed(2)],
    ["cu", "INR"],
    ["tn", encodeURIComponent(note.slice(0, 50))],
  ];
  return `upi://pay?${params.map(([k, v]) => `${k}=${v}`).join("&")}`;
}
