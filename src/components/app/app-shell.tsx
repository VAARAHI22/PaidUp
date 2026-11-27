import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { LogoMark } from "@/components/site/logo";

/** Native-style top bar: back button (or logo) and a screen title. */
export function AppHeader({ title, onBack }: { title: string; onBack?: () => void }) {
  return (
    <header className="sticky top-0 z-20 print:hidden border-b border-border bg-background/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-5xl items-center gap-1 px-2">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            className="inline-flex size-11 items-center justify-center rounded-lg hover:bg-muted"
          >
            <ChevronLeft className="size-6" />
          </button>
        ) : (
          <Link href="/" aria-label="PaidUp home" className="inline-flex size-11 items-center justify-center">
            <LogoMark />
          </Link>
        )}
        <h1 className="font-heading text-lg font-semibold">{title}</h1>
      </div>
    </header>
  );
}

/** Fixed bottom area for the screen's main action. */
export function BottomBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 print:hidden border-t border-border bg-background/95 backdrop-blur">
      <div className="mx-auto flex max-w-lg items-center gap-3 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {children}
      </div>
    </div>
  );
}
