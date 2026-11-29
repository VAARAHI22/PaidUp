import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  Briefcase,
  Calculator,
  Camera,
  ChevronDown,
  FileText,
  GraduationCap,
  Languages,
  MessageSquareText,
  Mic,
  Palette,
  QrCode,
  ReceiptIndianRupee,
  ShieldCheck,
  Laptop,
  CalendarHeart,
  Check,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Logo } from "@/components/site/logo";
import { FeatureTabs } from "@/components/site/feature-tabs";
import { cn } from "@/lib/utils";

const trust = [
  { icon: ShieldCheck, label: "GST-correct" },
  { icon: QrCode, label: "UPI QR on every invoice" },
  { icon: Languages, label: "English and Hindi" },
  { icon: BellRing, label: "Polite reminders" },
];

// Late-payment figures for India, each from a named report (see links on the page).
const problemStats = [
  { figure: "94%", text: "of Indian firms had customers pay later than agreed in the past 12 months.", source: "Coface, 2026" },
  { figure: "63%", text: "of credit-based B2B sales in India are hit by overdue invoices.", source: "Atradius, 2025" },
  { figure: "64%", text: "of Indian firms faced at least one customer payment default in the past 12 months.", source: "Coface, 2026" },
  { figure: "7%", text: "of B2B invoices in India end up as bad debts that are never paid.", source: "Atradius, 2025" },
];

const audiences = [
  { icon: Palette, label: "Designers" },
  { icon: Laptop, label: "Developers" },
  { icon: Camera, label: "Photographers" },
  { icon: GraduationCap, label: "Tutors" },
  { icon: Briefcase, label: "Consultants" },
  { icon: CalendarHeart, label: "Event planners" },
];

const tools = [
  { icon: FileText, title: "Quote maker", body: "Turn a voice note into a clear, priced quote." },
  { icon: ReceiptIndianRupee, title: "Invoice maker", body: "GST invoices with a UPI QR code built in." },
  { icon: MessageSquareText, title: "Reminder writer", body: "Friendly follow-ups in the right tone." },
  { icon: Calculator, title: "GST calculator", body: "CGST, SGST or IGST, worked out instantly." },
];

const steps = [
  { title: "Speak the job", body: "Record a voice note or type a few lines in English or Hindi." },
  { title: "Share the quote, then invoice in one tap", body: "Send the quote on WhatsApp. When the client agrees, one tap turns it into an invoice with a UPI QR code." },
  { title: "Get paid without the awkwardness", body: "See who owes you and send polite reminders until the money arrives." },
];

const faqs = [
  {
    q: "What is PaidUp?",
    a: "PaidUp is a quote and invoice maker for Indian freelancers. You describe a job by voice or text, and it drafts the quote, the invoice and the payment reminders for you.",
  },
  {
    q: "Can I speak in Hindi?",
    a: "Yes. You can describe the job in English, Hindi or a mix of both. Your client can get the quote and invoice in English or Hindi; you choose with one button.",
  },
  {
    q: "How does PaidUp handle GST?",
    a: "It adds CGST and SGST for clients in your state, and IGST for clients in other states, at the rate you choose. Always check the quote before you send it.",
  },
  {
    q: "How do my clients pay me?",
    a: "Every invoice has a UPI QR code with the amount already filled in. Your client scans it with any UPI app.",
  },
  {
    q: "Do my clients need a GSTIN?",
    a: "No. GST is added to every invoice either way. If your client is GST-registered, add their GSTIN and it appears on the invoice.",
  },
];

const footerLinks = [
  { heading: "Product", links: ["Quote maker", "Invoice maker", "Reminders", "GST calculator"] },
  { heading: "Company", links: ["About", "Contact", "Privacy", "Terms"] },
];

export default function Home() {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      {/* Announcement bar */}
      <Link
        href="/app"
        className="flex min-h-11 items-center justify-center gap-2 bg-brand-soft px-4 py-2 text-center text-[15px] font-medium text-primary"
      >
        New: describe jobs in Hindi by voice
        <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
      </Link>

      {/* Top bar */}
      <header className="sticky top-0 z-10 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            {[
              ["Features", "#features"],
              ["How it works", "#how-it-works"],
              ["FAQ", "#faq"],
            ].map(([label, href]) => (
              <a key={href} href={href} className={buttonVariants({ variant: "ghost", size: "sm" })}>
                {label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-1 sm:gap-2">
            <Link href="/login" className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "px-3")}>
              Log in
            </Link>
            <Link href="/signup" className={cn(buttonVariants({ size: "sm" }), "px-4")}>
              Sign up free
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-4 pt-14 pb-14 text-center sm:px-6 sm:pt-24 sm:pb-20">
          <p className="inline-flex items-center rounded-full border border-border bg-card px-3 py-1 text-[15px] font-medium">
            For Indian freelancers
          </p>
          <h1 className="mx-auto mt-5 max-w-3xl text-[2.5rem] leading-[1.05] font-bold sm:text-6xl">
            From voice note to <span className="text-primary">getting paid.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-[17px] leading-relaxed text-muted-foreground sm:text-lg">
            Describe the job in English or Hindi. PaidUp drafts a GST-correct quote, turns it into an
            invoice with a UPI QR code, and follows up politely until you&apos;re paid.
          </p>
          <div className="mx-auto mt-8 flex max-w-sm flex-col gap-3 sm:max-w-none sm:flex-row sm:justify-center">
            <Link href="/app" className={buttonVariants({ size: "lg" })}>
              Try the demo
            </Link>
            <a href="#how-it-works" className={buttonVariants({ size: "lg", variant: "outline" })}>
              See how it works
            </a>
          </div>
          <ul className="mt-10 grid grid-cols-2 gap-3 text-left sm:flex sm:flex-wrap sm:justify-center">
            {trust.map((t) => (
              <li
                key={t.label}
                className="flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-3 text-[15px] sm:px-4"
              >
                <t.icon className="size-5 shrink-0 text-primary" aria-hidden="true" />
                {t.label}
              </li>
            ))}
          </ul>
        </section>

        {/* The problem, in numbers (sourced) */}
        <section aria-labelledby="problem-title" className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 sm:pb-24">
          <div className="rounded-2xl border border-border bg-card p-6 sm:p-10">
            <h2 id="problem-title" className="max-w-2xl text-3xl font-bold sm:text-4xl">
              Getting paid shouldn&apos;t be the hardest part of the job.
            </h2>
            <p className="mt-3 max-w-xl text-muted-foreground">Late payments are the norm in India, not the exception.</p>

            <dl className="mt-8 grid gap-4 sm:grid-cols-2">
              {problemStats.map((st) => (
                <div key={st.figure} className="rounded-xl bg-brand-soft p-5 sm:p-6">
                  <dt className="font-heading text-5xl font-bold text-primary">{st.figure}</dt>
                  <dd className="mt-2 text-[17px] leading-snug">{st.text}</dd>
                  <dd className="mt-2 text-[13px] text-muted-foreground">{st.source}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-[14px] text-muted-foreground">
              Sources:{" "}
              <a
                href="https://www.coface.kr/news-economy-and-insights/coface-apac-payment-survey-2026-india-s-growth-story-faces-a-payment-risk-reality-check"
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2 hover:text-foreground"
              >
                Coface APAC Payment Survey 2026 (511 firms in India)
              </a>
              ;{" "}
              <a
                href="https://group.atradius.com/knowledge-and-research/reports/b2b-payment-practices-trends-india-2025"
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2 hover:text-foreground"
              >
                Atradius Payment Practices Barometer, India 2025
              </a>
              ;{" "}
              <a
                href="https://atradius.us/reports/payment-practices-barometer-b2b-payment-practices-trends-india-2024.html"
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2 hover:text-foreground"
              >
                India 2024
              </a>
              .
            </p>

            <div className="mt-10 grid gap-6 md:grid-cols-2 md:gap-10">
              <div>
                <h3 className="text-xl font-bold">What late payments cost</h3>
                <p className="mt-2 leading-relaxed text-muted-foreground">
                  Indian businesses waited <span className="font-semibold text-foreground">34 days on average</span>{" "}
                  beyond the due date to turn invoices into cash (Atradius, India 2024). For a freelancer, that&apos;s a
                  month of rent, bills and EMIs paid from savings, plus hours spent chasing instead of working.
                </p>
              </div>
              <div>
                <h3 className="text-xl font-bold">What freelancers do today</h3>
                <p className="mt-2 leading-relaxed text-muted-foreground">
                  Most make invoices by hand in Word, Excel or a template, guess the CGST/SGST/IGST split, and chase
                  clients with awkward WhatsApp messages, or stay silent for fear of losing future work.
                </p>
              </div>
            </div>

            <div className="mt-10 rounded-xl border border-border p-5 sm:p-6">
              <p className="text-[17px] font-semibold">PaidUp helps you get paid on time:</p>
              <ul className="mt-3 space-y-2.5">
                {[
                  "Clear, GST-correct invoices",
                  "A UPI QR code so clients can pay in seconds",
                  "Polite reminders that track exactly who still owes you",
                ].map((b) => (
                  <li key={b} className="flex items-start gap-3">
                    <span className="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-soft text-primary">
                      <Check className="size-4" aria-hidden="true" />
                    </span>
                    {b}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Feature tabs */}
        <section id="features" className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-16 sm:px-6 sm:pb-24">
          <h2 className="text-3xl font-bold sm:text-4xl">Everything you need to get paid</h2>
          <p className="mt-3 max-w-xl text-muted-foreground">
            From the first quote to the final payment, in one simple app.
          </p>
          <div className="mt-8">
            <FeatureTabs />
          </div>
        </section>

        {/* Dark band: who it's for */}
        <section className="band-dark text-on-dark">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
            <h2 className="text-3xl font-bold sm:text-4xl">Made for every kind of freelancer</h2>
            <p className="mt-3 max-w-xl text-on-dark-muted">
              If you do the work and send the bill yourself, PaidUp is for you.
            </p>
            <ul className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
              {audiences.map((a) => (
                <li
                  key={a.label}
                  className="flex items-center gap-3 rounded-xl border border-on-dark-border p-4 sm:p-5"
                >
                  <a.icon className="size-6 shrink-0 text-on-dark-accent" aria-hidden="true" />
                  <span className="font-medium">{a.label}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Tools */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <h2 className="text-3xl font-bold sm:text-4xl">Simple tools for everyday work</h2>
          <p className="mt-3 max-w-xl text-muted-foreground">Each one does one job, and does it well.</p>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {tools.map((t) => (
              <li key={t.title} className="flex flex-col rounded-xl border border-border bg-card p-6">
                <span className="inline-flex size-11 items-center justify-center rounded-lg bg-brand-soft text-primary">
                  <t.icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className="mt-5 text-lg font-semibold">{t.title}</h3>
                <p className="mt-1.5 flex-1 leading-relaxed text-muted-foreground">{t.body}</p>
                <Link
                  href="/app"
                  className="mt-4 inline-flex min-h-11 items-center gap-1.5 font-semibold text-primary"
                >
                  Open <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="scroll-mt-20 border-y border-border bg-card">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
            <h2 className="text-3xl font-bold sm:text-4xl">How it works</h2>
            <ol className="mt-8 grid gap-4 md:grid-cols-3 md:gap-6">
              {steps.map((s, i) => (
                <li key={s.title} className="rounded-xl border border-border bg-background p-6">
                  <span className="inline-flex size-11 items-center justify-center rounded-full bg-primary font-heading text-lg font-bold text-primary-foreground">
                    {i + 1}
                  </span>
                  <h3 className="mt-5 text-xl font-semibold leading-snug">{s.title}</h3>
                  <p className="mt-2 leading-relaxed text-muted-foreground">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* AI section */}
        <section className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-2 lg:items-center lg:gap-16">
          <div>
            <h2 className="text-3xl font-bold sm:text-4xl">AI that understands how you talk</h2>
            <p className="mt-3 leading-relaxed text-muted-foreground">
              Speak the way you normally would, in English, Hindi or both. PaidUp picks out the client,
              the work, the price and the GST, and lays it all out as a proper quote.
            </p>
            <Link href="/app" className={cn(buttonVariants(), "mt-7 w-full sm:w-auto")}>
              Try a voice note
              <Mic aria-hidden="true" />
            </Link>
          </div>
          <div className="space-y-3">
            <div className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center gap-3">
                <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <Mic className="size-5" aria-hidden="true" />
                </span>
                <div aria-hidden="true" className="flex h-8 flex-1 items-center gap-1">
                  {[3, 6, 4, 8, 5, 7, 3, 6, 8, 4, 6, 3, 5, 7, 4, 6, 3, 5].map((h, i) => (
                    <span key={i} className="w-1 rounded-full bg-primary/60" style={{ height: `${h * 4}px` }} />
                  ))}
                </div>
                <span className="text-[15px] text-muted-foreground">0:12</span>
              </div>
              <p className="mt-4 leading-relaxed">
                &ldquo;Priya Sharma, Pune ke liye logo banaya 12 hazaar ka, aur brand guide 8 hazaar ka. Plus GST.&rdquo;
              </p>
            </div>
            <div className="flex justify-center text-primary" aria-hidden="true">
              <ChevronDown className="size-6" />
            </div>
            <div className="rounded-xl border border-primary/30 bg-card p-5 text-[15px]">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-heading font-semibold">Quote Q-014 for Priya Sharma</span>
                <span className="rounded-full bg-brand-soft px-2.5 py-1 text-[13px] font-medium text-primary">Ready</span>
              </div>
              {[
                ["Logo design", "₹12,000"],
                ["Brand guide", "₹8,000"],
                ["CGST 9% + SGST 9%", "₹3,600"],
              ].map(([l, v]) => (
                <div key={l} className="flex justify-between py-2 text-muted-foreground">
                  <span>{l}</span>
                  <span>{v}</span>
                </div>
              ))}
              <div className="flex justify-between border-t border-border pt-3 font-semibold">
                <span>Total</span>
                <span>₹23,600</span>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-20 border-t border-border bg-card">
          <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-24">
            <h2 className="text-3xl font-bold sm:text-4xl">Questions, answered</h2>
            <div className="mt-8 divide-y divide-border rounded-xl border border-border bg-background">
              {faqs.map((f) => (
                <details key={f.q} className="group px-5">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 font-semibold [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <ChevronDown
                      className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </summary>
                  <p className="pb-5 leading-relaxed text-muted-foreground">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Green band */}
        <section className="band-accent text-primary-foreground">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <p className="max-w-3xl font-heading text-3xl leading-tight font-bold tracking-tight sm:text-5xl">
              Built in India for World
            </p>
            <p className="mt-4 max-w-xl text-primary-foreground/80">
              Start with a voice note. Your first quote takes about a minute.
            </p>
            <Link
              href="/app"
              className={cn(
                buttonVariants({ size: "lg" }),
                "mt-8 w-full bg-card text-primary hover:bg-brand-soft sm:w-auto"
              )}
            >
              Try the demo
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4">
          <div className="md:col-span-2">
            <Logo />
            <p className="mt-3 max-w-xs text-muted-foreground">
              Quotes, invoices and polite reminders for Indian freelancers.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-6 md:col-span-2">
            {footerLinks.map((col) => (
              <div key={col.heading}>
                <h3 className="font-heading font-semibold">{col.heading}</h3>
                <ul className="mt-2">
                  {col.links.map((l) => (
                    <li key={l}>
                      <a href="#" className="inline-flex min-h-11 items-center text-muted-foreground hover:text-foreground">
                        {l}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="border-t border-border">
          <p className="mx-auto max-w-6xl px-4 py-6 text-[15px] text-muted-foreground sm:px-6">
            © 2026 PaidUp. Made in India.
          </p>
        </div>
      </footer>
    </div>
  );
}
