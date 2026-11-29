import Link from "next/link";
import { ChevronLeft, FilePlus2, Wallet } from "lucide-react";
import { cn } from "@/lib/utils";
import { LogoMark } from "@/components/site/logo";
import { AccountButton } from "./account-button";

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

export type AppTab = "new" | "payments";

/** Top bar for the two main screens, with New quote / Payments tabs. */
export function AppTabsHeader({ active, onChange }: { active: AppTab; onChange: (t: AppTab) => void }) {
  const tabs: { id: AppTab; label: string; icon: typeof Wallet }[] = [
    { id: "new", label: "New quote", icon: FilePlus2 },
    { id: "payments", label: "Payments", icon: Wallet },
  ];
  return (
    <header className="sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur print:hidden">
      <div className="mx-auto max-w-5xl px-4">
        <div className="flex h-14 items-center gap-2">
          <Link href="/" aria-label="PaidUp home" className="inline-flex min-h-11 items-center gap-2">
            <LogoMark />
            <span className="font-heading text-lg font-bold">PaidUp</span>
          </Link>
          <div className="ml-auto">
            <AccountButton />
          </div>
        </div>
        <div role="tablist" aria-label="Sections" className="mx-auto grid max-w-lg grid-cols-2 gap-1 rounded-full bg-muted p-1 mb-3">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active === t.id}
              onClick={() => onChange(t.id)}
              className={cn(
                "inline-flex h-11 items-center justify-center gap-2 rounded-full font-semibold transition-colors",
                active === t.id ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <t.icon className="size-4" aria-hidden="true" />
              {t.label}
            </button>
          ))}
        </div>
      </div>
    </header>
  );
}
