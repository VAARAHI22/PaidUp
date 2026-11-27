"use client";

import { useState } from "react";
import { BellRing, Check, Eye, FilePlus2, RotateCcw, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatINR } from "@/lib/gst";
import { dueStatus, loadInvoices, recordReminder, setPaid, type DueState, type SavedInvoice } from "@/lib/invoices";
import { displayDate, isoDate } from "@/lib/storage";
import { cn } from "@/lib/utils";
import { AppHeader } from "./app-shell";
import { InvoicePreviewStep } from "./invoice-preview-step";
import { ReminderStep } from "./reminder-step";

type Filter = "unpaid" | "overdue" | "paid" | "all";
type Screen = { name: "list" } | { name: "view"; id: string } | { name: "remind"; id: string; from: "list" | "view" };

const badge: Record<DueState, string> = {
  overdue: "bg-destructive/10 text-destructive",
  today: "bg-[#fdecd2] text-[#8a4600]",
  soon: "bg-brand-soft text-primary",
  later: "bg-muted text-muted-foreground",
  none: "bg-muted text-muted-foreground",
  paid: "bg-brand-soft text-primary",
};

function ago(iso: string): string {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  return days <= 0 ? "today" : days === 1 ? "yesterday" : `${days} days ago`;
}

/** Payments tab: what's owed, by whom, and reminders. */
export function Payments({ header, onNewQuote }: { header: React.ReactNode; onNewQuote: () => void }) {
  const [list, setList] = useState<SavedInvoice[]>(() => loadInvoices());
  const [today] = useState(() => isoDate(new Date()));
  const [view, setView] = useState<"invoices" | "clients">("invoices");
  const [filter, setFilter] = useState<Filter>("unpaid");
  const [client, setClient] = useState<string | null>(null);
  const [screen, setScreen] = useState<Screen>({ name: "list" });

  const withStatus = list.map((inv) => ({ inv, due: dueStatus(inv, today) }));
  const unpaid = withStatus.filter((x) => x.inv.status === "unpaid");
  const overdue = unpaid.filter((x) => x.due.state === "overdue");
  const sum = (xs: typeof withStatus) => xs.reduce((s, x) => s + x.inv.totalPaise, 0);

  const shown = withStatus
    .filter((x) =>
      filter === "all" ? true : filter === "paid" ? x.inv.status === "paid" : filter === "overdue" ? x.due.state === "overdue" : x.inv.status === "unpaid"
    )
    .filter((x) => !client || (x.inv.invoice.to?.name ?? "") === client)
    .sort((a, b) => {
      const rank = (s: DueState) => ({ overdue: 0, today: 1, soon: 2, later: 3, none: 4, paid: 5 })[s];
      if (rank(a.due.state) !== rank(b.due.state)) return rank(a.due.state) - rank(b.due.state);
      if (a.due.state === "overdue") return b.due.days - a.due.days;
      return a.due.days - b.due.days;
    });

  const clients = (() => {
    const m = new Map<string, { name: string; total: number; count: number; overdue: number }>();
    for (const x of unpaid) {
      const name = x.inv.invoice.to?.name || "Unknown client";
      const c = m.get(name) ?? { name, total: 0, count: 0, overdue: 0 };
      c.total += x.inv.totalPaise;
      c.count += 1;
      if (x.due.state === "overdue") c.overdue += 1;
      m.set(name, c);
    }
    return [...m.values()].sort((a, b) => b.overdue - a.overdue || b.total - a.total);
  })();

  const find = (id: string) => list.find((x) => x.id === id);

  if (screen.name === "view") {
    const rec = find(screen.id);
    if (rec) {
      const due = dueStatus(rec, today);
      return (
        <>
          <AppHeader title={`${rec.invoice.title} ${rec.invoice.number}`} onBack={() => setScreen({ name: "list" })} />
          <InvoicePreviewStep
            invoice={rec.invoice}
            items={rec.items}
            rate={rec.rate}
            footer={
              <div className="mt-5 space-y-3">
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4">
                  <span className={cn("rounded-full px-3 py-1 text-[14px] font-semibold", badge[due.state])}>{due.label}</span>
                  <Button variant="outline" size="sm" onClick={() => setList(setPaid(rec.id, rec.status !== "paid", today))}>
                    {rec.status === "paid" ? <RotateCcw aria-hidden="true" /> : <Check aria-hidden="true" />}
                    {rec.status === "paid" ? "Mark unpaid" : "Mark paid"}
                  </Button>
                </div>
                {rec.status !== "paid" && (
                  <Button variant="secondary" size="lg" className="w-full" onClick={() => setScreen({ name: "remind", id: rec.id, from: "view" })}>
                    <BellRing aria-hidden="true" />
                    Send a payment reminder
                  </Button>
                )}
              </div>
            }
          />
        </>
      );
    }
  }

  if (screen.name === "remind") {
    const rec = find(screen.id);
    if (rec) {
      const back = () => setScreen(screen.from === "view" ? { name: "view", id: rec.id } : { name: "list" });
      return (
        <>
          <AppHeader title="Payment reminder" onBack={back} />
          <ReminderStep
            invoice={rec.invoice}
            totalPaise={rec.totalPaise}
            onSent={(tone) => {
              recordReminder(rec.id, tone);
              setList(loadInvoices());
            }}
          />
        </>
      );
    }
  }

  return (
    <>
      {header}
      <main className="mx-auto w-full max-w-lg flex-1 space-y-5 px-4 pt-5 pb-16">
        {list.length === 0 ? (
          <div className="flex flex-col items-center rounded-2xl border border-border bg-card px-6 py-10 text-center">
            <span className="inline-flex size-14 items-center justify-center rounded-full bg-brand-soft text-primary">
              <BellRing className="size-6" aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-xl font-bold">No invoices yet</h2>
            <p className="mt-1.5 text-muted-foreground">
              Invoices you create show up here, so you can see who owes you and send polite reminders.
            </p>
            <Button className="mt-5" onClick={onNewQuote}>
              <FilePlus2 aria-hidden="true" />
              Create a quote
            </Button>
          </div>
        ) : (
          <>
            {/* Summary */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-border bg-card p-4">
                <p className="text-[14px] text-muted-foreground">Outstanding</p>
                <p className="mt-1 font-heading text-2xl font-bold">{formatINR(sum(unpaid))}</p>
                <p className="text-[14px] text-muted-foreground">
                  {unpaid.length} {unpaid.length === 1 ? "invoice" : "invoices"}
                </p>
              </div>
              <div className={cn("rounded-2xl border p-4", overdue.length ? "border-destructive/30 bg-destructive/5" : "border-border bg-card")}>
                <p className="text-[14px] text-muted-foreground">Overdue</p>
                <p className={cn("mt-1 font-heading text-2xl font-bold", overdue.length && "text-destructive")}>
                  {formatINR(sum(overdue))}
                </p>
                <p className="text-[14px] text-muted-foreground">
                  {overdue.length} {overdue.length === 1 ? "invoice" : "invoices"}
                </p>
              </div>
            </div>

            {/* View switch */}
            <div role="tablist" aria-label="View" className="grid grid-cols-2 gap-1 rounded-xl border border-border bg-card p-1">
              {(
                [
                  ["invoices", "Invoices"],
                  ["clients", "By client"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={view === id}
                  onClick={() => setView(id)}
                  className={cn(
                    "h-11 rounded-lg font-semibold transition-colors",
                    view === id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
                  )}
                >
                  {label}
                </button>
              ))}
            </div>

            {view === "clients" ? (
              clients.length === 0 ? (
                <p className="rounded-xl bg-muted/60 p-4 text-center text-muted-foreground">Nobody owes you money right now.</p>
              ) : (
                <ul className="space-y-3">
                  {clients.map((c) => (
                    <li key={c.name} className="rounded-2xl border border-border bg-card p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-lg font-semibold break-words">{c.name}</p>
                          <p className="text-[15px] text-muted-foreground">
                            {c.count} unpaid {c.count === 1 ? "invoice" : "invoices"}
                          </p>
                        </div>
                        <p className="shrink-0 font-heading text-xl font-bold">{formatINR(c.total)}</p>
                      </div>
                      <div className="mt-3 flex items-center justify-between gap-3">
                        {c.overdue > 0 ? (
                          <span className={cn("rounded-full px-3 py-1 text-[14px] font-semibold", badge.overdue)}>
                            {c.overdue} overdue
                          </span>
                        ) : (
                          <span className={cn("rounded-full px-3 py-1 text-[14px] font-semibold", badge.soon)}>Not overdue</span>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setClient(c.name);
                            setFilter("unpaid");
                            setView("invoices");
                          }}
                        >
                          <Users aria-hidden="true" />
                          See invoices
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )
            ) : (
              <>
                <div className="flex flex-wrap gap-2" role="group" aria-label="Filter">
                  {(
                    [
                      ["unpaid", "Unpaid"],
                      ["overdue", "Overdue"],
                      ["paid", "Paid"],
                      ["all", "All"],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={filter === id}
                      onClick={() => setFilter(id)}
                      className={cn(
                        "h-11 rounded-full border px-4 text-[15px] font-medium transition-colors",
                        filter === id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-brand-soft"
                      )}
                    >
                      {label}
                    </button>
                  ))}
                  {client && (
                    <button
                      type="button"
                      onClick={() => setClient(null)}
                      className="inline-flex h-11 items-center gap-1.5 rounded-full border border-primary bg-brand-soft px-4 text-[15px] font-medium text-primary"
                      aria-label={`Clear client filter ${client}`}
                    >
                      {client}
                      <X className="size-4" aria-hidden="true" />
                    </button>
                  )}
                </div>

                {shown.length === 0 ? (
                  <p className="rounded-xl bg-muted/60 p-4 text-center text-muted-foreground">No invoices here.</p>
                ) : (
                  <ul className="space-y-3">
                    {shown.map(({ inv, due }) => {
                      const last = inv.reminders[inv.reminders.length - 1];
                      return (
                        <li key={inv.id} className="rounded-2xl border border-border bg-card p-4">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-lg font-semibold break-words">{inv.invoice.to?.name ?? "Client"}</p>
                              <p className="text-[15px] text-muted-foreground">
                                {inv.invoice.number} · {displayDate(inv.invoice.date)}
                              </p>
                            </div>
                            <p className="shrink-0 font-heading text-xl font-bold">{formatINR(inv.totalPaise)}</p>
                          </div>
                          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                            <span className={cn("rounded-full px-3 py-1 text-[14px] font-semibold", badge[due.state])}>
                              {due.state === "paid" && inv.paidOn ? `Paid ${displayDate(inv.paidOn)}` : due.label}
                            </span>
                            {last && inv.status !== "paid" && (
                              <span className="text-[14px] text-muted-foreground">
                                Last reminder {ago(last.at)} ({last.tone[0].toUpperCase() + last.tone.slice(1)})
                              </span>
                            )}
                          </div>
                          <div className="mt-3 grid grid-cols-3 gap-2">
                            {inv.status !== "paid" ? (
                              <Button size="sm" onClick={() => setScreen({ name: "remind", id: inv.id, from: "list" })}>
                                <BellRing aria-hidden="true" />
                                Remind
                              </Button>
                            ) : (
                              <span />
                            )}
                            <Button
                              variant="outline"
                              size="sm"
                              aria-label={inv.status === "paid" ? "Mark as unpaid" : "Mark as paid"}
                              onClick={() => setList(setPaid(inv.id, inv.status !== "paid", today))}
                            >
                              {inv.status === "paid" ? <RotateCcw aria-hidden="true" /> : <Check aria-hidden="true" />}
                              {inv.status === "paid" ? "Unpaid" : "Paid"}
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => setScreen({ name: "view", id: inv.id })}>
                              <Eye aria-hidden="true" />
                              View
                            </Button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </>
            )}
          </>
        )}
      </main>
    </>
  );
}
