"use client";

import { useState } from "react";
import { Landmark, Pencil, Plus, QrCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UPI_RE, bankProblems, type BankDetails, type PaymentDetails } from "@/lib/payment";

const emptyBank = (): BankDetails => ({ holder: "", bank: "", account: "", ifsc: "" });

/** "Add Bank Account Details" and "Add UPI Details" cards. */
export function PaymentSection({
  value,
  onChange,
  defaultHolder,
}: {
  value: PaymentDetails;
  onChange: (p: PaymentDetails) => void;
  defaultHolder: string;
}) {
  return (
    <section aria-labelledby="payment-heading">
      <h2 id="payment-heading" className="text-xl font-bold">
        Payment details
      </h2>
      <p className="mt-1 text-muted-foreground">Shown on the invoice so your client knows how to pay you.</p>
      <div className="mt-4 grid gap-4 md:grid-cols-2 md:gap-6">
        <BankCard
          value={value.bank}
          defaultHolder={defaultHolder}
          onSave={(bank) => onChange({ ...value, bank })}
        />
        <UpiCard value={value.upi} onSave={(upi) => onChange({ ...value, upi })} />
      </div>
    </section>
  );
}

function CardShell({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-border bg-muted/50 p-5 text-center sm:p-6">
      <span className="inline-flex size-14 items-center justify-center rounded-full bg-brand-soft text-primary">
        {icon}
      </span>
      {children}
    </div>
  );
}

function SavedRow({ label, value }: { label: string; value: string }) {
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium break-all">{value}</dd>
    </>
  );
}

function BankCard({
  value,
  defaultHolder,
  onSave,
}: {
  value: BankDetails | null;
  defaultHolder: string;
  onSave: (b: BankDetails | null) => void;
}) {
  const [form, setForm] = useState<BankDetails | null>(null);
  const [confirm, setConfirm] = useState("");
  const [tried, setTried] = useState(false);
  const icon = <Landmark className="size-6" aria-hidden="true" />;

  if (form) {
    const problems = bankProblems(form, confirm);
    const set = (patch: Partial<BankDetails>) => setForm({ ...form, ...patch });
    return (
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
        <h3 className="text-lg font-semibold">Bank account</h3>
        <div className="mt-4 space-y-4">
          <div>
            <Label htmlFor="bank-holder">Account holder name *</Label>
            <Input id="bank-holder" className="mt-2" value={form.holder} onChange={(e) => set({ holder: e.target.value })} />
          </div>
          <div>
            <Label htmlFor="bank-account">Account number *</Label>
            <Input
              id="bank-account"
              className="mt-2"
              inputMode="numeric"
              autoComplete="off"
              value={form.account}
              onChange={(e) => set({ account: e.target.value.replace(/\D/g, "").slice(0, 18) })}
            />
          </div>
          <div>
            <Label htmlFor="bank-account2">Re-enter account number *</Label>
            <Input
              id="bank-account2"
              className="mt-2"
              inputMode="numeric"
              autoComplete="off"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value.replace(/\D/g, "").slice(0, 18))}
            />
          </div>
          <div>
            <Label htmlFor="bank-ifsc">IFSC *</Label>
            <Input
              id="bank-ifsc"
              className="mt-2 uppercase placeholder:normal-case"
              maxLength={11}
              autoComplete="off"
              placeholder="e.g. HDFC0001234"
              value={form.ifsc}
              onChange={(e) => set({ ifsc: e.target.value.toUpperCase().replace(/[^0-9A-Z]/g, "") })}
            />
          </div>
          <div>
            <Label htmlFor="bank-name">Bank name (optional)</Label>
            <Input id="bank-name" className="mt-2" value={form.bank} onChange={(e) => set({ bank: e.target.value })} />
          </div>
        </div>
        {tried && problems.length > 0 && (
          <ul role="alert" className="mt-4 space-y-1 text-[14px] text-destructive">
            {problems.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        )}
        <div className="mt-5 flex gap-2">
          <Button variant="outline" className="flex-1" onClick={() => setForm(null)}>
            Cancel
          </Button>
          <Button
            className="flex-[2]"
            onClick={() => {
              setTried(true);
              if (problems.length === 0) {
                onSave({ ...form, holder: form.holder.trim(), bank: form.bank.trim() });
                setForm(null);
              }
            }}
          >
            Save bank account
          </Button>
        </div>
      </div>
    );
  }

  const openForm = () => {
    const start = value ?? { ...emptyBank(), holder: defaultHolder };
    setForm(start);
    setConfirm(value?.account ?? "");
    setTried(false);
  };

  if (value) {
    return (
      <CardShell icon={icon}>
        <h3 className="mt-3 text-lg font-semibold">Bank account</h3>
        <dl className="mt-3 grid w-full grid-cols-[110px_1fr] gap-x-3 gap-y-1.5 text-left text-[15px]">
          <SavedRow label="Name" value={value.holder} />
          {value.bank && <SavedRow label="Bank" value={value.bank} />}
          <SavedRow label="Account no." value={value.account} />
          <SavedRow label="IFSC" value={value.ifsc} />
        </dl>
        <div className="mt-4 flex gap-2">
          <Button variant="outline" size="sm" onClick={openForm}>
            <Pencil aria-hidden="true" />
            Edit
          </Button>
          <Button variant="ghost" size="sm" onClick={() => onSave(null)}>
            Remove
          </Button>
        </div>
      </CardShell>
    );
  }

  return (
    <CardShell icon={icon}>
      <h3 className="mt-3 text-lg font-semibold">Add bank account details</h3>
      <p className="mt-1.5 text-muted-foreground">
        Show your bank details on this and future invoices, so clients can pay by bank transfer.
      </p>
      <Button className="mt-4" onClick={openForm}>
        <Plus aria-hidden="true" />
        Add bank account
      </Button>
    </CardShell>
  );
}

function UpiCard({ value, onSave }: { value: string | null; onSave: (u: string | null) => void }) {
  const [form, setForm] = useState<string | null>(null);
  const [tried, setTried] = useState(false);
  const icon = <QrCode className="size-6" aria-hidden="true" />;

  if (form !== null) {
    const ok = UPI_RE.test(form);
    return (
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
        <h3 className="text-lg font-semibold">UPI</h3>
        <div className="mt-4">
          <Label htmlFor="upi-id">UPI ID *</Label>
          <Input
            id="upi-id"
            className="mt-2"
            autoComplete="off"
            autoCapitalize="none"
            placeholder="e.g. yourname@okhdfcbank"
            value={form}
            onChange={(e) => setForm(e.target.value.trim())}
          />
          <p className="mt-1.5 text-[14px] text-muted-foreground">
            Find it in Google Pay, PhonePe or Paytm under your profile.
          </p>
          {tried && !ok && (
            <p role="alert" className="mt-1.5 text-[14px] text-destructive">
              A UPI ID looks like name@bank. Please check it.
            </p>
          )}
        </div>
        <div className="mt-5 flex gap-2">
          <Button variant="outline" className="flex-1" onClick={() => setForm(null)}>
            Cancel
          </Button>
          <Button
            className="flex-[2]"
            onClick={() => {
              setTried(true);
              if (ok) {
                onSave(form);
                setForm(null);
              }
            }}
          >
            Save UPI ID
          </Button>
        </div>
      </div>
    );
  }

  const openForm = () => {
    setForm(value ?? "");
    setTried(false);
  };

  if (value) {
    return (
      <CardShell icon={icon}>
        <h3 className="mt-3 text-lg font-semibold">UPI</h3>
        <p className="mt-2 font-medium break-all">{value}</p>
        <p className="mt-1 text-[14px] text-muted-foreground">A QR code with the amount appears on the invoice.</p>
        <div className="mt-4 flex gap-2">
          <Button variant="outline" size="sm" onClick={openForm}>
            <Pencil aria-hidden="true" />
            Edit
          </Button>
          <Button variant="ghost" size="sm" onClick={() => onSave(null)}>
            Remove
          </Button>
        </div>
      </CardShell>
    );
  }

  return (
    <CardShell icon={icon}>
      <h3 className="mt-3 text-lg font-semibold">Add UPI details</h3>
      <p className="mt-1.5 text-muted-foreground">
        Collect payments via UPI apps such as Google Pay, PhonePe and Paytm.
      </p>
      <Button className="mt-4" onClick={openForm}>
        <Plus aria-hidden="true" />
        Add UPI ID
      </Button>
    </CardShell>
  );
}
