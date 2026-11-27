"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2, UserPlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { calculateTotals, formatINR, toPaise, type GstRate, type LineItem } from "@/lib/gst";
import { STATES, emptyParty, partyProblems, stateName, type Party } from "@/lib/india";
import { KEYS, addDays, load, save } from "@/lib/storage";
import { cn } from "@/lib/utils";
import { BottomBar } from "./app-shell";
import { LogoUpload } from "./logo-upload";
import { PartyForm, PartySummary } from "./party";

export type CustomField = { id: string; label: string; value: string };

export type InvoiceDraft = {
  title: string;
  subtitle: string;
  showSubtitle: boolean;
  number: string;
  po: string;
  date: string; // "2026-11-28"
  due: string; // "" = no due date
  custom: CustomField[];
  logo: string | null;
  by: Party;
  to: Party | null;
  shipping: boolean;
  ship: Party;
};

/** Which GST applies on an invoice, based on your GSTIN and both states. */
export function invoiceTax(inv: InvoiceDraft, rate: GstRate) {
  const registered = Boolean(inv.by.gstin);
  const sameState = !inv.to || inv.by.state === inv.to.state;
  return { registered, sameState, rate: registered ? rate : (0 as GstRate) };
}

let uid = 1;
const newId = (p: string) => `${p}-${uid++}`;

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
  const [editingBy, setEditingBy] = useState(() => partyProblems(invoice.by).length > 0);
  const [clientForm, setClientForm] = useState<Party | null>(() =>
    !invoice.to && prefillClientName && !clients.some((c) => c.name === prefillClientName)
      ? { ...emptyParty(newId("client")), name: prefillClientName }
      : null
  );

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
  if (partyProblems(invoice.by).length || editingBy) missing.push("your details");
  if (!invoice.to || partyProblems(invoice.to).length) missing.push("client");
  if (invoice.shipping && (!invoice.ship.name.trim() || !invoice.ship.state)) missing.push("shipping details");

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

        {/* Invoice details + logo */}
        <div className="mt-8 grid gap-8 md:grid-cols-[1fr_280px] md:gap-12">
          <div className="space-y-5">
            <Field label="Invoice No" required htmlFor="inv-no">
              <Input id="inv-no" value={invoice.number} onChange={(e) => update({ number: e.target.value })} />
            </Field>
            <Field label="PO Number" htmlFor="inv-po">
              <Input id="inv-po" value={invoice.po} onChange={(e) => update({ po: e.target.value })} placeholder="Optional" />
            </Field>
            <Field label="Invoice Date" required htmlFor="inv-date">
              <Input
                id="inv-date"
                type="date"
                value={invoice.date}
                onChange={(e) => update({ date: e.target.value })}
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

            {invoice.custom.map((f, i) => (
              <div key={f.id} className="grid gap-2 md:grid-cols-[160px_1fr] md:items-center">
                <Input
                  aria-label={`Custom field ${i + 1} name`}
                  value={f.label}
                  placeholder="Field name"
                  onChange={(e) =>
                    update({ custom: invoice.custom.map((x) => (x.id === f.id ? { ...x, label: e.target.value } : x)) })
                  }
                />
                <div className="flex items-center gap-1">
                  <Input
                    aria-label={`Custom field ${i + 1} value`}
                    value={f.value}
                    placeholder="Value"
                    onChange={(e) =>
                      update({ custom: invoice.custom.map((x) => (x.id === f.id ? { ...x, value: e.target.value } : x)) })
                    }
                  />
                  <button
                    type="button"
                    onClick={() => update({ custom: invoice.custom.filter((x) => x.id !== f.id) })}
                    aria-label={`Remove custom field ${i + 1}`}
                    className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-destructive"
                  >
                    <Trash2 className="size-5" />
                  </button>
                </div>
              </div>
            ))}
            <Button
              variant="ghost"
              size="sm"
              className="-ml-2 text-primary"
              onClick={() => update({ custom: [...invoice.custom, { id: newId("field"), label: "", value: "" }] })}
            >
              <Plus aria-hidden="true" />
              Add custom fields
            </Button>
          </div>

          <LogoUpload value={invoice.logo} onChange={(logo) => update({ logo })} />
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
                    value={invoice.by}
                    onChange={(by) => update({ by })}
                  />
                  <Button
                    className="mt-5 w-full"
                    disabled={partyProblems(invoice.by).length > 0}
                    onClick={() => setEditingBy(false)}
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
                  <PartyForm idPrefix="to" nameLabel="Client name" value={clientForm} onChange={setClientForm} />
                  <div className="mt-5 flex gap-2">
                    <Button variant="outline" className="flex-1" onClick={() => setClientForm(null)}>
                      Cancel
                    </Button>
                    <Button
                      className="flex-[2]"
                      disabled={partyProblems(clientForm).length > 0}
                      onClick={() => saveClient(clientForm)}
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
                  <Button onClick={() => setClientForm(emptyParty(newId("client")))}>
                    <UserPlus aria-hidden="true" />
                    Add new client
                  </Button>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Shipping */}
        <div className="mt-6">
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              checked={invoice.shipping}
              onChange={(e) =>
                update({
                  shipping: e.target.checked,
                  ship:
                    e.target.checked && !invoice.ship.name && invoice.to
                      ? { ...invoice.to, id: "ship" }
                      : invoice.ship,
                })
              }
              className="size-6 accent-primary"
            />
            <span className="font-medium">Add shipping details</span>
          </label>
          {invoice.shipping && (
            <div className="mt-3 grid gap-4 rounded-xl border border-border bg-card p-4 md:max-w-xl">
              <div>
                <Label htmlFor="ship-name">Ship to (name) *</Label>
                <Input
                  id="ship-name"
                  className="mt-2"
                  value={invoice.ship.name}
                  onChange={(e) => update({ ship: { ...invoice.ship, name: e.target.value } })}
                />
              </div>
              <div>
                <Label htmlFor="ship-address">Shipping address</Label>
                <Textarea
                  id="ship-address"
                  className="mt-2 min-h-24"
                  value={invoice.ship.address}
                  onChange={(e) => update({ ship: { ...invoice.ship, address: e.target.value } })}
                />
              </div>
              <div>
                <Label htmlFor="ship-state">State *</Label>
                <NativeSelect
                  id="ship-state"
                  className="mt-2"
                  value={invoice.ship.state}
                  onChange={(e) => update({ ship: { ...invoice.ship, state: e.target.value } })}
                >
                  <option value="">Select a state</option>
                  {STATES.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.name}
                    </option>
                  ))}
                </NativeSelect>
              </div>
            </div>
          )}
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
                  <span>{i.description || "Item"}</span>
                  <span className="shrink-0">{formatINR(toPaise(i.amount))}</span>
                </li>
              ))}
          </ul>
          <div className="mt-2 border-t border-border pt-2">
            {totals.taxes.map((t) => (
              <div key={t.label} className="flex justify-between py-1 text-muted-foreground">
                <span>{t.label}</span>
                <span>{formatINR(t.paise)}</span>
              </div>
            ))}
            <div className="mt-1 flex justify-between text-lg font-semibold">
              <span>Total</span>
              <span>{formatINR(totals.total)}</span>
            </div>
          </div>
          <p className="mt-3 text-[14px] text-muted-foreground">
            {!tax.registered
              ? "No GST is charged because you haven't added a GSTIN."
              : invoice.to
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
