# PaidUp

**From voice note to getting paid.** An AI quote and invoice maker for Indian freelancers.

Describe a job by voice or text, in English or Hindi. PaidUp drafts a GST-correct quote, turns it into an invoice with a UPI QR code, and sends polite payment reminders on WhatsApp.

- **Live app:** https://paidup-chi.vercel.app
- **Demo video (5 min):** https://www.loom.com/share/99f23a0322df41e7a97df46cc1285257

## What it does

- **Voice or text, English or Hindi.** Say "Website for Priya Sharma, ₹30,000 plus GST" or "प्रिया के लिए वेबसाइट बीस हज़ार रुपये" and get a draft quote.
- **GST done right.** "Plus GST" and "with GST" on the same quote, per-item rates (0, 5, 18, 40%), CGST + SGST or IGST by state, totals rounded to the rupee.
- **Quote and invoice in English or हिन्दी.** The client chooses the language of the document.
- **Invoice with a UPI QR code.** Clients pay with Google Pay, PhonePe, Paytm or any UPI app; bank details optional.
- **Payments tab.** Unpaid, overdue and paid invoices, part payments and balance due.
- **Polite reminders.** Gentle, firm and final messages in English or Hindi, sent on WhatsApp with a tap-to-pay link.

## How the AI is kept honest

- Speech: Sarvam AI (saaras:v4), with Hindi numbers like "डेढ़ लाख" converted to digits.
- Drafting: Sarvam AI (sarvam-105b), with Claude Haiku as an automatic backup.
- Every draft is checked in code: missing prices, changed numbers, "with GST" vs "plus GST", weekly counts. If a check fails, the AI is asked again.
- Hindi descriptions are read by both AIs and their totals compared.
- All tax maths is done in code, never by the AI.

## Built with

Next.js 16, React 19, Tailwind CSS 4, shadcn/ui, Sarvam AI, Anthropic Claude.

## Run it locally

```bash
npm install
npm run dev
```

Create `.env.local` with `SARVAM_API_KEY` and `ANTHROPIC_API_KEY`, then open http://localhost:3000.
