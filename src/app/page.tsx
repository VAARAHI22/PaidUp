import Link from "next/link";
import { FileCheck2, IndianRupee, Mic } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Logo } from "@/components/site/logo";
import { cn } from "@/lib/utils";

const steps = [
  {
    icon: Mic,
    title: "Speak the job",
    body: "Record a quick voice note or type a few lines in English or Hindi. PaidUp turns it into a clear, GST-correct quote.",
  },
  {
    icon: FileCheck2,
    title: "Client accepts, invoice is ready",
    body: "Share the quote by link. Once your client says yes, the invoice is created for you with a UPI QR code built in.",
  },
  {
    icon: IndianRupee,
    title: "Get paid without the awkwardness",
    body: "PaidUp sends polite, well-timed reminders so you never have to chase anyone yourself.",
  },
];

export default function Home() {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      {/* Top bar */}
      <header className="sticky top-0 z-10 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
          <Logo />
          <nav className="flex items-center gap-1 sm:gap-2">
            <Link
              href="/app"
              className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "px-3")}
            >
              Try demo
            </Link>
            <Link
              href="/app"
              className={cn(buttonVariants({ size: "sm" }), "px-4")}
            >
              Sign up free
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-4 pt-14 pb-16 sm:px-6 sm:pt-24 sm:pb-24">
          <div className="max-w-2xl">
            <p className="mb-5 inline-flex items-center rounded-full bg-brand-soft px-3 py-1 text-sm font-medium text-primary">
              For Indian freelancers
            </p>
            <h1 className="text-[2.5rem] leading-[1.05] font-bold sm:text-6xl">
              From voice note to getting paid.
            </h1>
            <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-muted-foreground sm:text-lg">
              Describe the job in English or Hindi. PaidUp drafts a GST-correct
              quote, turns it into an invoice with a UPI QR code, and follows up
              politely until you&apos;re paid.
            </p>
            <Link
              href="/app"
              className={cn(
                buttonVariants({ size: "lg" }),
                "mt-8 w-full sm:w-auto"
              )}
            >
              Try the demo
            </Link>
          </div>
        </section>

        {/* How it works */}
        <section
          id="how-it-works"
          className="border-t border-border bg-card"
          aria-labelledby="how-it-works-title"
        >
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
            <h2
              id="how-it-works-title"
              className="text-3xl font-bold sm:text-4xl"
            >
              How it works
            </h2>
            <ol className="mt-8 grid gap-4 md:grid-cols-3 md:gap-6">
              {steps.map((step, i) => (
                <li
                  key={step.title}
                  className="rounded-xl border border-border bg-background p-6"
                >
                  <div className="flex items-center gap-3">
                    <span className="inline-flex size-11 items-center justify-center rounded-lg bg-brand-soft text-primary">
                      <step.icon className="size-5" aria-hidden="true" />
                    </span>
                    <span className="font-heading text-sm font-semibold text-muted-foreground">
                      Step {i + 1}
                    </span>
                  </div>
                  <h3 className="mt-5 text-xl font-semibold leading-snug">
                    {step.title}
                  </h3>
                  <p className="mt-2 leading-relaxed text-muted-foreground">
                    {step.body}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Green band */}
        <section className="bg-primary text-primary-foreground">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
            <p className="max-w-3xl font-heading text-3xl leading-tight font-bold tracking-tight sm:text-5xl">
              Built on Indian AI, for Indian freelancers.
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span>PaidUp. Made in India.</span>
          <span>Quotes, invoices and reminders for freelancers.</span>
        </div>
      </footer>
    </div>
  );
}
