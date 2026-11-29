"use client";

import { useState } from "react";
import { Pencil, Plus, UserPlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { calculateTotals, formatINR, formatRoundOff, toPaise, type GstRate, type LineItem, gstNote, itemRate } from "@/lib/gst";
import { emptyParty, partyProblems, problemMessage, stateName, type Party } from "@/lib/india";
import type { PaymentDetails } from "@/lib/payment";
import { inclGstNote, type DocLang } from "@/lib/doc-labels";
import { KEYS, addDays, daysBetweenIso, load, save } from "@/lib/storage";
import { cn } from "@/lib/utils";
import { BottomBar } from "./app-shell";
import { PartyForm, PartySummary } from "./party";
import { PaymentSection } from "./payment-section";

export type InvoiceDraft = {
  id: string; // stays the same while editing, used to save it
  lang?: DocLang; // language of the invoice document (English or Hindi)
  title: string;
  subtitle: string;
  showSubtitle: boolean;
  number: string;
  date: string; // "2026-11-28"
  due: string; // "" = no due date
  by: Party;
  to: Party | null;
  payment: PaymentDetails;
};

/** Which GST applies on an invoice, based on your GSTIN and both states. */
export function invoiceTax(inv: InvoiceDraft, rate: GstRate) {
  // GST is always added at the quote's rate, whether or not the client is registered.
  const sameState = !inv.to || inv.by.state === inv.to.state;
  return { registered: true, sameState, rate };
}

// Must be unique across page reloads, or a new client would replace an old saved one.
const newId = (p: string) => `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export function InvoiceStep({
  invoice,
  setInvoice,
  items,
  rate,
  prefillClientName,
  onEditItems,
  onNext,
}: {
  invoice: InvoiceDraft;
  setInvoice: (i: InvoiceDraft) => void;
  items: LineItem[];
  rate: GstRate;
  prefillClientName: string;
  onEditItems: () => void;
  onNext: () => void;
}) {
  const update = (patch: Partial<InvoiceDraft>) => setInvoice({ ...invoice, ...patch });

  // Saved clients live on this device.
  const [clients, setClients] = useState<Party[]>(() => load<Party[]>(KEYS.clients, []));
  const [editingBy, setEditingBy] = useState(() => partyProblems(invoice.by, "seller").length > 0);
  // Billed To always starts on "select from the list or add a new client".
  const [clientForm, setClientForm] = useState<Party | null>(null);
  const [byTried, setByTried] = useState(false);
  const [clientTried, setClientTried] = useState(false);

  const tax = invoiceTax(invoice, rate);
  const totals = calculateTotals(items, tax.rate, tax.sameState);

  function saveClient(c: Party) {
    const next = clients.some((x) => x.id === c.id) ? clients.map((x) => (x.id === c.id ? c : x)) : [...clients, c];
    setClients(next);
    save(KEYS.clients, next);
    update({ to: c });
    setClientForm(null);
  }

  const missing: string[] = [];
  if (!invoice.number.trim()) missing.push("invoice number");
  if (!invoice.date) missing.push("invoice date");
  if (partyProblems(invoice.by, "seller").length || editingBy) missing.push("your details");
  if (!invoice.to || partyProblems(invoice.to).length) missing.push("client");

  return (
    <>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-6 pb-36 sm:px-6">
        {/* Title and subtitle */}
        <div className="flex flex-col items-center text-center">
          <label className="group relative inline-flex items-center gap-2">
            <span className="sr-only">Document title</span>
            <input
              value={invoice.title}
              onChange={(e) => update({ title: e.target.value })}
              size={Math.max(invoice.title.length, 4)}
              className="min-h-12 max-w-[80vw] border-b-2 border-dashed border-border bg-transparent text-center font-heading text-3xl font-bold outline-none focus:border-primary sm:text-4xl"
            />
            <Pencil className="size-5 text-muted-foreground" aria-hidden="true" />
          </label>
          {invoice.showSubtitle ? (
            <div className="mt-3 flex w-full max-w-md items-center gap-1">
              <Input
                aria-label="Subtitle"
                value={invoice.subtitle}
                onChange={(e) => update({ subtitle: e.target.value })}
                placeholder="e.g. Brand design project"
                className="text-center"
              />
              <button
                type="button"
                onClick={() => update({ showSubtitle: false, subtitle: "" })}
                aria-label="Remove subtitle"
                className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted"
              >
                <X className="size-5" />
              </button>
            </div>
          ) : (
            <Button variant="ghost" size="sm" className="mt-2 text-primary" onClick={() => update({ showSubtitle: true })}>
              <Plus aria-hidden="true" />
              Add subtitle
            </Button>
          )}
        </div>

        {/* Invoice language (what the client sees) */}
        <div className="mx-auto mt-5 max-w-sm">
          <p className="text-center text-[14px] text-muted-foreground">Invoice language</p>
          <div className="mt-2 grid grid-cols-2 gap-2" role="group" aria-label="Invoice language">
            {(
              [
                ["en", "English"],
                ["hi", "हिन्दी"],
              ] as const
            ).map(([code, label]) => (
              <button
                key={code}
                type="button"
                aria-pressed={(invoice.lang ?? "en") === code}
                onClick={() =>
                  update({
                    lang: code,
                    // Swap the title too, unless the user typed their own.
                    title:
                      invoice.title === "Invoice" || invoice.title === "इनवॉइस"
                        ? code === "hi"
                          ? "इनवॉइस"
                          : "Invoice"
                        : invoice.title,
                  })
                }
                className={cn(
                  "h-11 rounded-lg border font-medium transition-colors",
                  (invoice.lang ?? "en") === code
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card hover:bg-brand-soft"
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Invoice details */}
        <div className="mt-8 max-w-2xl">
          <div className="space-y-5">
            <Field label="Invoice No" required htmlFor="inv-no">
              <Input id="inv-no" value={invoice.number} onChange={(e) => update({ number: e.target.value })} />
            </Field>
            <Field label="Invoice Date" required htmlFor="inv-date">
              <Input
                id="inv-date"
                type="date"
                value={invoice.date}
                onChange={(e) => {
                  // Keep the same payment term: move the due date along with the invoice date.
                  const next = e.target.value;
                  const term = invoice.date && invoice.due ? daysBetweenIso(invoice.date, invoice.due) : null;
                  update({ date: next, due: next && term !== null ? addDays(next, term) : invoice.due });
                }}
              />
            </Field>
            <Field label="Due Date" htmlFor="inv-due">
              <div className="flex items-center gap-1">
                <Input id="inv-due" type="date" value={invoice.due} onChange={(e) => update({ due: e.target.value })} />
                {invoice.due && (
                  <button
                    type="button"
                    onClick={() => update({ due: "" })}
                    aria-label="Clear due date"
                    className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted"
                  >
                    <X className="size-5" />
                  </button>
                )}
              </div>
              <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Due in">
                {[7, 15, 30].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => invoice.date && update({ due: addDays(invoice.date, d) })}
                    className={cn(
                      "h-11 rounded-full border px-4 text-[15px] font-medium transition-colors",
                      invoice.date && invoice.due === addDays(invoice.date, d)
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-card hover:bg-brand-soft"
                    )}
                  >
                    {d} days
                  </button>
                ))}
              </div>
            </Field>

          </div>
        </div>

        {/* Billed by / billed to */}
        <div className="mt-10 grid gap-4 md:grid-cols-2 md:gap-6">
          <section className="rounded-2xl border border-border bg-muted/50 p-4 sm:p-5" aria-labelledby="billed-by">
            <h2 id="billed-by" className="text-xl font-bold">
              Billed By <span className="font-sans text-[15px] font-normal text-muted-foreground">(Your details)</span>
            </h2>
            <div className="mt-4">
              {editingBy ? (
                <div className="rounded-xl border border-border bg-card p-4">
                  <PartyForm
                    idPrefix="by"
                    nameLabel="Your name or business name"
                    askRegistered
                    role="seller"
                    value={invoice.by}
                    onChange={(by) => update({ by })}
                  />
                  <Problems show={byTried} problems={partyProblems(invoice.by, "seller")} party={invoice.by} />
                  <Button
                    className="mt-5 w-full"
                    onClick={() => {
                      setByTried(true);
                      if (partyProblems(invoice.by, "seller").length === 0) {
                        save(KEYS.business, invoice.by); // remember (and copy to your account)
                        setEditingBy(false);
                        setByTried(false);
                      }
                    }}
                  >
                    Save my details
                  </Button>
                </div>
              ) : (
                <PartySummary party={invoice.by} onEdit={() => setEditingBy(true)} />
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-muted/50 p-4 sm:p-5" aria-labelledby="billed-to">
            <h2 id="billed-to" className="text-xl font-bold">
              Billed To <span className="font-sans text-[15px] font-normal text-muted-foreground">(Client&apos;s details)</span>
            </h2>
            <div className="mt-4 space-y-3">
              {!clientForm && (
                <NativeSelect
                  aria-label="Select a client"
                  value={invoice.to?.id ?? ""}
                  onChange={(e) => update({ to: clients.find((c) => c.id === e.target.value) ?? null })}
                >
                  <option value="">{clients.length ? "Select a client" : "No saved clients yet"}</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </NativeSelect>
              )}

              {clientForm ? (
                <div className="rounded-xl border border-border bg-card p-4">
                  <PartyForm
                    idPrefix="to"
                    nameLabel="Client name"
                    value={clientForm}
                    onChange={setClientForm}
                    gstinHint="Their state and PAN fill in automatically."
                    askRegistered
                  />
                  <Problems show={clientTried} problems={partyProblems(clientForm)} party={clientForm} />
                  <div className="mt-5 flex gap-2">
                    <Button
                      variant="outline"
                      className="flex-1"
                      onClick={() => {
                        setClientForm(null);
                        setClientTried(false);
                      }}
                    >
                      Cancel
                    </Button>
                    <Button
                      className="flex-[2]"
                      onClick={() => {
                        setClientTried(true);
                        if (partyProblems(clientForm).length === 0) {
                          saveClient(clientForm);
                          setClientTried(false);
                        }
                      }}
                    >
                      Save client
                    </Button>
                  </div>
                </div>
              ) : invoice.to ? (
                <PartySummary party={invoice.to} onEdit={() => setClientForm(invoice.to)} />
              ) : (
                <div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-card px-4 py-6 text-center">
                  <p className="text-muted-foreground">
                    {clients.length ? "Select a client from the list" : "Add your first client"}
                  </p>
                  {clients.length > 0 && <p className="text-[14px] font-medium text-muted-foreground">OR</p>}
                  <Button
                    onClick={() =>
                      setClientForm({
                        ...emptyParty(newId("client")),
                        // Use the client name from the quote, unless it's already a saved client.
                        name: clients.some((c) => c.name === prefillClientName) ? "" : prefillClientName,
                        registered: false,
                      })
                    }
                  >
                    <UserPlus aria-hidden="true" />
                    Add new client
                  </Button>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Payment details */}
        <div className="mt-10">
          <PaymentSection
            value={invoice.payment}
            onChange={(payment) => {
              update({ payment });
              save(KEYS.payment, payment); // remember (and copy to your account)
            }}
            defaultHolder={invoice.by.name}
          />
        </div>

        {/* Items and tax */}
        <section className="mt-8 rounded-2xl border border-border bg-card p-4 sm:p-5 md:max-w-xl">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">Items</h2>
            <Button variant="ghost" size="sm" className="-mr-2 text-primary" onClick={onEditItems}>
              <Pencil aria-hidden="true" />
              Edit items
            </Button>
          </div>
          <ul className="mt-2 divide-y divide-border">
            {items
              .filter((i) => toPaise(i.amount) > 0)
              .map((i) => (
                <li key={i.id} className="flex justify-between gap-4 py-2.5">
                  <span>
                    {i.description || "Item"}
                    {gstNote(i, rate) && (
                    <span className="ml-1.5 text-[13px] text-muted-foreground">({gstNote(i, rate)})</span>
                  )}
                    {inclGstNote(i, itemRate(i, tax.rate), "en", formatINR, toPaise) && (
                      <span className="mt-0.5 block text-[13px] text-muted-foreground">
                        {inclGstNote(i, itemRate(i, tax.rate), "en", formatINR, toPaise)}
                      </span>
                    )}
                  </span>
                  <span className="shrink-0">{formatINR(toPaise(i.amount))}</span>
                </li>
              ))}
          </ul>
          <div className="mt-2 border-t border-border pt-2">
            <div className="flex justify-between py-1 font-medium">
              <span>Total amount before tax</span>
              <span>{formatINR(totals.subtotal)}</span>
            </div>
            {totals.taxes.map((t) => (
              <div key={t.label} className="flex justify-between py-1 text-muted-foreground">
                <span>{t.label}</span>
                <span>{formatINR(t.paise)}</span>
              </div>
            ))}
            {totals.roundOff !== 0 && (
              <div className="flex justify-between py-1 text-muted-foreground">
                <span>Round off</span>
                <span>{formatRoundOff(totals.roundOff)}</span>
              </div>
            )}
            <div className="mt-1 flex justify-between gap-3 border-t border-border pt-2 text-lg font-semibold">
              <span>Total amount after tax</span>
              <span>{formatINR(totals.total)}</span>
            </div>
          </div>
          <p className="mt-3 text-[14px] text-muted-foreground">
            {invoice.to
                ? `Place of supply: ${stateName(invoice.to.state)}. ${tax.sameState ? "CGST + SGST (same state)." : "IGST (different state)."}`
                : "Select a client to work out CGST + SGST or IGST."}
          </p>
        </section>
      </main>

      <BottomBar>
        <div className="flex w-full flex-col gap-2">
          {missing.length > 0 && (
            <p className="text-center text-[14px] text-muted-foreground">Still needed: {missing.join(", ")}</p>
          )}
          <Button size="lg" className="w-full" disabled={missing.length > 0} onClick={onNext}>
            Preview invoice
          </Button>
        </div>
      </BottomBar>
    </>
  );
}

function Problems({ show, problems, party }: { show: boolean; problems: string[]; party: Party }) {
  if (!show || problems.length === 0) return null;
  return (
    <ul role="alert" className="mt-4 space-y-1 rounded-lg bg-destructive/5 p-3 text-[14px] text-destructive">
      {problems.map((p) => (
        <li key={p}>{problemMessage(p, party)}</li>
      ))}
    </ul>
  );
}

function Field({
  label,
  required,
  htmlFor,
  children,
}: {
  label: string;
  required?: boolean;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-2 md:grid-cols-[160px_1fr] md:items-start">
      <Label htmlFor={htmlFor} className="md:mt-4">
        {label}
        {required && <span className="text-destructive">*</span>}
      </Label>
      <div>{children}</div>
    </div>
  );
}
