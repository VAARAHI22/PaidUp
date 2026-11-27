// Polite payment reminder messages, in English and Hindi.

export type Tone = "gentle" | "firm" | "final";
export type ReminderLang = "en" | "hi";

export type ReminderInput = {
  clientName: string;
  senderName: string;
  invoiceNo: string;
  amount: string; // amount still owed, formatted, e.g. "₹23,600"
  received?: string; // already paid, formatted (only for part payments)
  dueDate: string; // formatted, e.g. "13 Dec 2026", or "" if none
  daysOverdue: number;
  upi: string | null;
  hasBank: boolean;
  payLink?: string; // web link that opens the QR code
};

export const TONES: { id: Tone; label: string; when: string }[] = [
  { id: "gentle", label: "Gentle", when: "Before the due date" },
  { id: "firm", label: "Firm", when: "On the due date" },
  { id: "final", label: "Final", when: "After the due date" },
];

/** Pick a sensible tone from the due date: before = gentle, on the day = firm, after = final. */
export function suggestTone(todayIso: string, dueIso: string): Tone {
  if (!dueIso || todayIso < dueIso) return "gentle";
  if (todayIso === dueIso) return "firm";
  return "final";
}

/** Whole days between two "YYYY-MM-DD" dates (b - a). */
export function daysBetween(aIso: string, bIso: string): number {
  const ms = new Date(`${bIso}T00:00:00`).getTime() - new Date(`${aIso}T00:00:00`).getTime();
  return Math.round(ms / 86_400_000);
}

const firstName = (name: string) => name.trim().split(/\s+/)[0] || "there";

function payLine(i: ReminderInput, lang: ReminderLang): string {
  const parts: string[] = [];
  if (lang === "en") {
    if (i.upi && i.payLink) parts.push(`Tap to pay by UPI or scan the QR code: ${i.payLink}\nUPI ID: ${i.upi}`);
    else if (i.upi) parts.push(`You can pay instantly by UPI to ${i.upi}, or by scanning the QR code.`);
    if (i.hasBank) parts.push(i.upi ? "Bank transfer details are on the invoice too." : "Bank transfer details are on the invoice.");
  } else {
    if (i.upi && i.payLink) parts.push(`UPI से भुगतान करने या QR कोड देखने के लिए यहाँ टैप करें: ${i.payLink}\nUPI ID: ${i.upi}`);
    else if (i.upi) parts.push(`आप UPI ID ${i.upi} पर या QR कोड स्कैन करके तुरंत भुगतान कर सकते हैं।`);
    if (i.hasBank) parts.push(i.upi ? "बैंक ट्रांसफ़र की जानकारी भी इनवॉइस पर दी गई है।" : "बैंक ट्रांसफ़र की जानकारी इनवॉइस पर दी गई है।");
  }
  return parts.join(" ");
}

export function writeReminder(tone: Tone, lang: ReminderLang, i: ReminderInput): string {
  const name = firstName(i.clientName);
  const pay = payLine(i, lang);
  const days = Math.max(i.daysOverdue, 1);

  if (lang === "hi") {
    const due = i.dueDate ? ` (भुगतान तिथि: ${i.dueDate})` : "";
    const inv = i.received ? `इनवॉइस ${i.invoiceNo} की बकाया राशि ${i.amount}` : `इनवॉइस ${i.invoiceNo} के ${i.amount}`;
    const thanks = i.received ? ` आपका ${i.received} का भुगतान मिल गया है, धन्यवाद।` : "";
    const d = i.dueDate;
    const overdue = i.daysOverdue > 0;
    const today = i.daysOverdue === 0 && d;
    const body = {
      gentle: `नमस्ते ${name} जी, आशा है आप ठीक हैं। बस एक छोटा-सा रिमाइंडर: ${inv} का भुगतान जल्द देय है${due}।`,
      firm: overdue
        ? `नमस्ते ${name} जी, एक रिमाइंडर: ${inv} का भुगतान ${d} को देय था। कृपया भुगतान करके बता दें।`
        : `नमस्ते ${name} जी, एक रिमाइंडर: ${inv} का भुगतान ${today ? "आज" : d ? `${d} तक` : "जल्द"} देय है। भुगतान हो जाने पर कृपया बता दें।`,
      final: overdue
        ? `नमस्ते ${name} जी, ${inv} का भुगतान${d ? ` ${d} को` : ""} देय था और अब ${days} दिन बीत चुके हैं। कृपया जल्द से जल्द भुगतान कर दें। अगर आप भुगतान कर चुके हैं, तो इस संदेश को नज़रअंदाज़ करें।`
        : `नमस्ते ${name} जी, यह अंतिम रिमाइंडर है: ${inv} का भुगतान ${today ? "आज" : d ? `${d} तक` : "जल्द"} करना है। कृपया समय पर भुगतान कर दें। अगर आप भुगतान कर चुके हैं, तो इस संदेश को नज़रअंदाज़ करें।`,
    }[tone] + thanks;
    return [body, pay, `धन्यवाद,\n${i.senderName}`].filter(Boolean).join("\n\n");
  }

  const inv = i.received
    ? `the balance of ${i.amount} on invoice ${i.invoiceNo}`
    : `invoice ${i.invoiceNo} for ${i.amount}`;
  const thanks = i.received ? ` Thank you for the ${i.received} already received.` : "";
  const d = i.dueDate;
  const overdue = i.daysOverdue > 0;
  const when = i.daysOverdue === 0 && d ? "today" : d ? `on ${d}` : "soon";
  const late = `${days} ${days === 1 ? "day" : "days"} overdue`;
  const body = {
    gentle: `Hi ${name}, hope you're doing well! Just a gentle reminder that ${inv} is due${d ? ` on ${d}` : " soon"}.`,
    firm: overdue
      ? `Hi ${name}, a quick reminder that ${inv} was due on ${d}. Please let me know once the payment is done.`
      : `Hi ${name}, a quick reminder that ${inv} is due ${when}. Please let me know once the payment is done.`,
    final: overdue
      ? `Hi ${name}, ${inv} was due${d ? ` on ${d}` : ""} and is now ${late}. I'd be grateful if you could clear it at the earliest. If you've already paid, please ignore this message.`
      : `Hi ${name}, this is a final reminder that ${inv} is due ${when}. Please make sure it's cleared on time. If you've already paid, please ignore this message.`,
  }[tone] + thanks;
  return [body, pay, `Thank you,\n${i.senderName}`].filter(Boolean).join("\n\n");
}
