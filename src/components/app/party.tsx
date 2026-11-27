"use client";

import { Pencil } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { GSTIN_RE, PAN_RE, STATES, infoFromGstin, stateName, type Party } from "@/lib/india";

/** Form for your details or a client's details. */
export function PartyForm({
  value,
  onChange,
  idPrefix,
  nameLabel,
  gstinHint = "State and PAN fill in automatically.",
  askRegistered = false,
  role = "client",
}: {
  value: Party;
  onChange: (p: Party) => void;
  idPrefix: string;
  nameLabel: string;
  gstinHint?: string;
  askRegistered?: boolean;
  role?: "seller" | "client";
}) {
  const set = (patch: Partial<Party>) => onChange({ ...value, ...patch });
  const gstinBad = value.gstin.length === 15 && !GSTIN_RE.test(value.gstin);
  const panBad = value.pan.length === 10 && !PAN_RE.test(value.pan);
  const seller = role === "seller";
  const registered = value.registered ?? Boolean(value.gstin);
  const showGstin = seller || !askRegistered || registered;
  const len = value.gstin.length;

  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor={`${idPrefix}-name`}>{nameLabel} *</Label>
        <Input
          id={`${idPrefix}-name`}
          className="mt-2"
          value={value.name}
          onChange={(e) => set({ name: e.target.value })}
          autoComplete="off"
        />
      </div>
      {askRegistered && !seller && (
        <div className="flex min-h-12 items-center justify-between gap-4 rounded-xl bg-muted/60 p-3">
          <div>
            <Label htmlFor={`${idPrefix}-registered`}>Client is GST-registered</Label>
            <p className="mt-1 text-[14px] text-muted-foreground">
              {registered ? "Their GSTIN is required on the invoice." : "Shown as unregistered on the invoice."} GST is
              added either way.
            </p>
          </div>
          <Switch
            id={`${idPrefix}-registered`}
            checked={registered}
            onCheckedChange={(v) => set(v ? { registered: true } : { registered: false, gstin: "" })}
          />
        </div>
      )}
      {showGstin && (
      <div>
        <Label htmlFor={`${idPrefix}-gstin`}>
          {seller ? "Your GSTIN *" : askRegistered ? "Client GSTIN *" : "GSTIN (optional)"}
        </Label>
        <Input
          id={`${idPrefix}-gstin`}
          className="mt-2 uppercase placeholder:normal-case"
          value={value.gstin}
          maxLength={15}
          aria-invalid={gstinBad || undefined}
          onChange={(e) => {
            const gstin = e.target.value.toUpperCase().replace(/[^0-9A-Z]/g, "");
            const info = infoFromGstin(gstin);
            // The first 2 digits are the state code: fill the state as soon as they're typed.
            const code = gstin.slice(0, 2);
            const codeState = /^[0-9]{2}$/.test(code) && stateName(code) ? code : "";
            set(info ? { gstin, state: info.state || value.state, pan: info.pan } : { gstin, state: codeState || value.state });
          }}
          placeholder="15 characters"
          autoComplete="off"
        />
        {gstinBad ? (
          <p className="mt-1.5 text-[14px] text-destructive">This GSTIN doesn&apos;t look right. Please check it.</p>
        ) : len > 0 && len < 15 ? (
          <p className="mt-1.5 text-[14px] text-muted-foreground">
            {len} of 15 characters. {15 - len} more to go.
          </p>
        ) : (
          <p className="mt-1.5 text-[14px] text-muted-foreground">{gstinHint}</p>
        )}
      </div>
      )}
      <div>
        <Label htmlFor={`${idPrefix}-state`}>State *</Label>
        <NativeSelect
          id={`${idPrefix}-state`}
          className="mt-2"
          value={value.state}
          onChange={(e) => set({ state: e.target.value })}
        >
          <option value="">Select a state</option>
          {STATES.map((s) => (
            <option key={s.code} value={s.code}>
              {s.name}
            </option>
          ))}
        </NativeSelect>
      </div>
      <div>
        <Label htmlFor={`${idPrefix}-pan`}>PAN (optional)</Label>
        <Input
          id={`${idPrefix}-pan`}
          className="mt-2 uppercase placeholder:normal-case"
          value={value.pan}
          maxLength={10}
          aria-invalid={panBad || undefined}
          onChange={(e) => set({ pan: e.target.value.toUpperCase().replace(/[^0-9A-Z]/g, "") })}
          autoComplete="off"
        />
        {panBad && <p className="mt-1.5 text-[14px] text-destructive">This PAN doesn&apos;t look right.</p>}
      </div>
      <div>
        <Label htmlFor={`${idPrefix}-address`}>Address (optional)</Label>
        <Textarea
          id={`${idPrefix}-address`}
          className="mt-2 min-h-24"
          value={value.address}
          onChange={(e) => set({ address: e.target.value })}
        />
      </div>
    </div>
  );
}

/** Saved details shown as a card with an Edit button. */
export function PartySummary({ party, onEdit }: { party: Party; onEdit: () => void }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-lg font-semibold break-words">{party.name}</p>
          {party.address && <p className="mt-1 whitespace-pre-line text-muted-foreground">{party.address}</p>}
          <p className="mt-1 text-muted-foreground">{stateName(party.state)}, India</p>
        </div>
        <button
          type="button"
          onClick={onEdit}
          className="-mt-2 -mr-2 inline-flex h-11 shrink-0 items-center gap-1.5 rounded-lg px-3 font-semibold text-primary hover:bg-brand-soft"
        >
          <Pencil className="size-4" aria-hidden="true" />
          Edit
        </button>
      </div>
      {(party.gstin || party.pan || party.registered === false) && (
        <dl className="mt-3 grid grid-cols-[72px_1fr] gap-x-3 gap-y-1.5 border-t border-border pt-3 text-[15px]">
          {(party.gstin || party.registered === false) && (
            <>
              <dt className="text-muted-foreground">GSTIN</dt>
              <dd className="font-medium break-all">{party.gstin || "Unregistered"}</dd>
            </>
          )}
          {party.pan && (
            <>
              <dt className="text-muted-foreground">PAN</dt>
              <dd className="font-medium">{party.pan}</dd>
            </>
          )}
        </dl>
      )}
    </div>
  );
}
