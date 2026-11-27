"use client";

import { Plus, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { GST_RATES, calculateTotals, formatINR, formatRoundOff, type GstRate, type LineItem } from "@/lib/gst";
import { cn } from "@/lib/utils";
import { BottomBar } from "./app-shell";

export type QuoteDraft = {
  clientName: string;
  sameState: boolean;
  rate: GstRate;
  items: LineItem[];
};

let nextId = 1;
export function newItem(description = ""): LineItem {
  return { id: `item-${nextId++}`, description, amount: "" };
}

export type AiNote = { ok: boolean; message: string } | null;

export function ReviewStep({
  draft,
  setDraft,
  aiNote,
  onNext,
}: {
  draft: QuoteDraft;
  setDraft: (d: QuoteDraft) => void;
  aiNote: AiNote;
  onNext: () => void;
}) {
  const totals = calculateTotals(draft.items, draft.rate, draft.sameState);
  const update = (patch: Partial<QuoteDraft>) => setDraft({ ...draft, ...patch });
  const updateItem = (id: string, patch: Partial<LineItem>) =>
    update({ items: draft.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) });

  return (
    <>
      <main className="mx-auto w-full max-w-lg flex-1 space-y-6 px-4 pt-6 pb-32">
        {aiNote && (
          <div
            role={aiNote.ok ? undefined : "alert"}
            className={cn(
              "flex gap-3 rounded-xl p-4 text-[15px] text-foreground",
              aiNote.ok ? "bg-brand-soft" : "border border-destructive/30 bg-card"
            )}
          >
            <Sparkles
              className={cn("mt-0.5 size-5 shrink-0", aiNote.ok ? "text-primary" : "text-destructive")}
              aria-hidden="true"
            />
            <p>{aiNote.message}</p>
          </div>
        )}

        <section className="space-y-4 rounded-xl border border-border bg-card p-4">
          <h2 className="text-lg font-semibold">Client</h2>
          <div>
            <Label htmlFor="client">Client name</Label>
            <Input
              id="client"
              className="mt-2"
              value={draft.clientName}
              onChange={(e) => update({ clientName: e.target.value })}
              placeholder="e.g. Priya Sharma"
              autoComplete="off"
            />
          </div>
          <div className="flex min-h-12 items-center justify-between gap-4">
            <div>
              <Label htmlFor="same-state">Client is in my state</Label>
              <p className="mt-1 text-[14px] text-muted-foreground">
                {draft.sameState ? "CGST + SGST will be charged" : "IGST will be charged"}
              </p>
            </div>
            <Switch
              id="same-state"
              checked={draft.sameState}
              onCheckedChange={(v) => update({ sameState: v })}
            />
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Items</h2>
          {draft.items.map((item, idx) => (
            <div key={item.id} className="space-y-3 rounded-xl border border-border bg-card p-4">
              <div className="flex items-center justify-between">
                <span className="text-[15px] font-medium text-muted-foreground">Item {idx + 1}</span>
                {draft.items.length > 1 && (
                  <button
                    type="button"
                    onClick={() => update({ items: draft.items.filter((i) => i.id !== item.id) })}
                    aria-label={`Remove item ${idx + 1}`}
                    className="-mr-2 inline-flex size-11 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-destructive"
                  >
                    <Trash2 className="size-5" />
                  </button>
                )}
              </div>
              <Input
                aria-label={`Item ${idx + 1} description`}
                value={item.description}
                onChange={(e) => updateItem(item.id, { description: e.target.value })}
                placeholder="What did you do?"
              />
              <div className="relative">
                <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted-foreground">
                  ₹
                </span>
                <Input
                  aria-label={`Item ${idx + 1} price`}
                  inputMode="decimal"
                  className="pl-8"
                  value={item.amount}
                  onChange={(e) => updateItem(item.id, { amount: e.target.value.replace(/[^0-9.,]/g, "") })}
                  placeholder="Price before GST"
                />
              </div>
            </div>
          ))}
          <Button variant="outline" className="w-full" onClick={() => update({ items: [...draft.items, newItem()] })}>
            <Plus aria-hidden="true" />
            Add item
          </Button>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold">GST rate</h2>
          <div className="grid grid-cols-4 gap-2" role="group" aria-label="GST rate">
            {GST_RATES.map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={draft.rate === r}
                onClick={() => update({ rate: r })}
                className={cn(
                  "h-12 rounded-lg border font-semibold transition-colors",
                  draft.rate === r
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card hover:bg-brand-soft"
                )}
              >
                {r === 0 ? "No GST" : `${r}%`}
              </button>
            ))}
          </div>
          <p className="text-[14px] text-muted-foreground">Most freelance services are charged at 18%.</p>
        </section>

        <section className="rounded-xl border border-border bg-card p-4">
          <div className="flex justify-between py-1.5 text-muted-foreground">
            <span>Subtotal</span>
            <span>{formatINR(totals.subtotal)}</span>
          </div>
          {totals.taxes.map((t) => (
            <div key={t.label} className="flex justify-between py-1.5 text-muted-foreground">
              <span>{t.label}</span>
              <span>{formatINR(t.paise)}</span>
            </div>
          ))}
          {totals.roundOff !== 0 && (
            <div className="flex justify-between py-1.5 text-muted-foreground">
              <span>Round off</span>
              <span>{formatRoundOff(totals.roundOff)}</span>
            </div>
          )}
          <div className="mt-2 flex justify-between border-t border-border pt-3 text-lg font-semibold">
            <span>Total</span>
            <span>{formatINR(totals.total)}</span>
          </div>
        </section>
      </main>

      <BottomBar>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] text-muted-foreground">Total</p>
          <p className="truncate font-heading text-xl font-bold">{formatINR(totals.total)}</p>
        </div>
        <Button size="lg" disabled={totals.subtotal <= 0} onClick={onNext}>
          Create quote
        </Button>
      </BottomBar>
    </>
  );
}
