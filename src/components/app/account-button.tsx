"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { logOut, useAccount } from "@/lib/account";

/** Top-right of the app: "Log in" for guests, or your initial with a Log out menu. */
export function AccountButton() {
  const account = useAccount();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  if (account.status === "loading") return <span className="size-11" aria-hidden="true" />;

  if (account.status === "out") {
    return (
      <Link
        href="/login"
        className="inline-flex min-h-11 items-center rounded-lg px-3 text-[15px] font-semibold text-primary hover:bg-brand-soft"
      >
        Log in
      </Link>
    );
  }

  const initial = account.name.trim().charAt(0).toUpperCase() || "P";
  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={`Account: ${account.name}`}
        className="inline-flex size-11 items-center justify-center rounded-full"
      >
        <span className="inline-flex size-9 items-center justify-center rounded-full bg-primary text-[15px] font-semibold text-primary-foreground">
          {initial}
        </span>
      </button>
      {open && (
        <div className="absolute right-0 top-12 z-30 w-64 rounded-xl border border-border bg-card p-2 shadow-lg">
          <div className="px-3 py-2">
            <p className="truncate font-semibold">{account.name}</p>
            <p className="truncate text-[14px] text-muted-foreground">{account.user.email}</p>
          </div>
          <button
            type="button"
            onClick={async () => {
              setOpen(false);
              await logOut();
              router.push("/");
            }}
            className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-left font-medium hover:bg-muted"
          >
            <LogOut className="size-5" aria-hidden="true" />
            Log out
          </button>
        </div>
      )}
    </div>
  );
}
