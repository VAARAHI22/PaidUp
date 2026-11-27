import Link from "next/link";
import { cn } from "@/lib/utils";

/** The PaidUp mark: a green rounded square with a white tick. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground",
        className
      )}
    >
      <svg viewBox="0 0 24 24" className="size-5" fill="none">
        <path
          d="M5 12.5l4.5 4.5L19 7.5"
          stroke="currentColor"
          strokeWidth="2.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

/** Logo mark plus the word "PaidUp", linking home. */
export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-11 items-center gap-2 rounded-lg"
      aria-label="PaidUp home"
    >
      <LogoMark />
      <span className="font-heading text-xl font-bold tracking-tight">
        PaidUp
      </span>
    </Link>
  );
}
