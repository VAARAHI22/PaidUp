"use client";

import { Plus, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { GST_RATES, calculateTotals, formatINR, formatRoundOff, itemRate, toPaise, type GstRate, type LineItem } from "@/lib/gst";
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

/** Plain-English summary of how an item was read: count x price, and how GST applies. */
function readAs(item: LineItem, quoteRate: GstRate): string {
  const r = itemRate(item, quoteRate);
  const said = item.gross ? Math.round(item.gross * 100) : toPaise(item.amount);
  const calc = item.description.replace(/(\d),(?=\d)/g, "$1").match(/(\d+)\s*x\s*₹?\s*(\d+(?:\.\d+)?)/i);
  const amountPart = calc
    ? `${calc[1]} × ${formatINR(Math.round(Number(calc[2]) * 100))} = ${formatINR(said)}`
    : formatINR(said);
  const gstPart =
    r === 0
      ? "no GST"
      : item.gross
        ? `price includes ${r}% GST (${formatINR(toPaise(item.amount))} before GST)`
        : `plus ${r}% GST`;
  return `${amountPart} · ${gstPart}`;
}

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
          <div>
            <p className="text-[15px] font-medium">Where is the client?</p>
            <div className="mt-2 grid grid-cols-2 gap-2" role="group" aria-label="Client location">
              {(
                [
                  [true, "Same state as me", "CGST + SGST added"],
                  [false, "Other state", "IGST added"],
                ] as const
              ).map(([same, title, sub]) => (
                <button
                  key={title}
                  type="button"
                  aria-pressed={draft.sameState === same}
                  onClick={() => update({ sameState: same })}
                  className={cn(
                    "flex min-h-16 flex-col items-start justify-center rounded-xl border px-3 py-2 text-left transition-colors",
                    draft.sameState === same
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card hover:bg-brand-soft"
                  )}
                >
                  <span className="font-semibold">{title}</span>
                  <span className={cn("text-[14px]", draft.sameState === same ? "opacity-85" : "text-muted-foreground")}>
                    {sub}
                  </span>
                </button>
              ))}
            </div>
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
                  onChange={(e) =>
                    updateItem(item.id, { amount: e.target.value.replace(/[^0-9.,]/g, ""), gross: undefined })
                  }
                  placeholder="Price before GST"
                />
              </div>
              {toPaise(item.amount) > 0 && (
                <p className="-mt-1 rounded-lg bg-muted/60 px-3 py-2 text-[14px] text-muted-foreground">
                  <span className="font-medium text-foreground">Read as:</span> {readAs(item, draft.rate)}
                </p>
              )}
              <NativeSelect
                aria-label={`Item ${idx + 1} GST`}
                value={item.rate === undefined || item.rate === null ? "" : String(item.rate)}
                onChange={(e) =>
                  updateItem(item.id, { rate: e.target.value === "" ? null : (Number(e.target.value) as GstRate) })
                }
              >
                <option value="">GST: same as quote ({draft.rate === 0 ? "No GST" : `${draft.rate}%`})</option>
                <option value="0">GST: No GST for this item</option>
                {GST_RATES.filter((r) => r > 0).map((r) => (
                  <option key={r} value={r}>
                    GST: {r}% for this item
                  </option>
                ))}
              </NativeSelect>
            </div>
          ))}
          <Button variant="outline" className="w-full" onClick={() => update({ items: [...draft.items, newItem()] })}>
            <Plus aria-hidden="true" />
            Add item
          </Button>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold">GST rate for the quote</h2>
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
          <p className="text-[14px] text-muted-foreground">
            Most freelance services are charged at 18%. You can change GST for a single item above.
          </p>
          {totals.taxes.length === 0 && totals.subtotal > 0 && (
            <div role="alert" className="flex flex-col gap-3 rounded-xl border border-[#e9b872] bg-[#fdf3e3] p-4 sm:flex-row sm:items-center">
              <p className="flex-1 text-[15px] text-[#6b3d00]">
                <span className="font-semibold">No GST will be added to this quote.</span> If you&apos;re GST-registered
                and this work is taxable, choose 18%.
              </p>
              <Button
                variant="outline"
                size="sm"
                className="shrink-0"
                onClick={() =>
                  update({ rate: 18, items: draft.items.map((i) => (i.rate === 0 ? { ...i, rate: null } : i)) })
                }
              >
                Use 18% GST
              </Button>
            </div>
          )}
        </section>

        <section className="rounded-xl border border-border bg-card p-4">
          <div className="flex justify-between py-1.5 text-muted-foreground">
            <span>Total amount before tax</span>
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
            <span>Total amount after tax</span>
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
