"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/site/logo";
import { friendlyAuthError, getSupabase } from "@/lib/supabase";

/** Page frame shared by log in, sign up and password pages. */
function AuthShell({ title, subtitle, children, footer }: { title: string; subtitle: string; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="mx-auto flex h-16 w-full max-w-md items-center px-4">
        <Logo />
      </header>
      <main className="mx-auto w-full max-w-md flex-1 px-4 pt-4 pb-12">
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-7">
          <h1 className="text-2xl font-bold">{title}</h1>
          <p className="mt-1.5 text-muted-foreground">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </div>
        {footer && <div className="mt-6 space-y-3 text-center text-[15px]">{footer}</div>}
      </main>
    </div>
  );
}

function Field({ id, label, children, hint }: { id: string; label: string; children: React.ReactNode; hint?: string }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && <p className="text-[14px] text-muted-foreground">{hint}</p>}
    </div>
  );
}

function PasswordInput({ id, value, onChange, autoComplete }: { id: string; value: string; onChange: (v: string) => void; autoComplete: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input
        id={id}
        type={show ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        required
        minLength={8}
        className="pr-12"
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? "Hide password" : "Show password"}
        className="absolute inset-y-0 right-0 inline-flex w-12 items-center justify-center text-muted-foreground hover:text-foreground"
      >
        {show ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
      </button>
    </div>
  );
}

function ErrorText({ message }: { message: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2.5 text-[15px] text-destructive">
      {message}
    </p>
  );
}

function SubmitButton({ busy, children }: { busy: boolean; children: React.ReactNode }) {
  return (
    <Button type="submit" size="lg" className="w-full" disabled={busy}>
      {busy && <Loader2 className="animate-spin" aria-hidden="true" />}
      {children}
    </Button>
  );
}

const demoLink = (
  <p className="text-muted-foreground">
    Just looking?{" "}
    <Link href="/app" className="font-semibold text-primary underline-offset-4 hover:underline">
      Try the demo without an account
    </Link>
  </p>
);

const notSetUp = "Accounts aren't available right now. You can still try the demo.";

export function SignUpForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [checkEmail, setCheckEmail] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const sb = getSupabase();
    if (!sb) return setError(notSetUp);
    if (password.length < 8) return setError("Please use a password of at least 8 characters.");
    setBusy(true);
    setError("");
    const { data, error } = await sb.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { full_name: name.trim() }, emailRedirectTo: `${window.location.origin}/app` },
    });
    setBusy(false);
    if (error) return setError(friendlyAuthError(error.message));
    if (data.session) router.push("/app");
    else setCheckEmail(true);
  }

  if (checkEmail) {
    return (
      <AuthShell title="Check your email" subtitle={`We sent a link to ${email}. Tap it to finish signing up.`}>
        <Link href="/login" className="font-semibold text-primary">
          Back to log in
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Create your free account"
      subtitle="Save your business details once and use them on every invoice, on any phone."
      footer={
        <>
          <p>
            Already have an account?{" "}
            <Link href="/login" className="font-semibold text-primary underline-offset-4 hover:underline">
              Log in
            </Link>
          </p>
          {demoLink}
        </>
      }
    >
      <form onSubmit={submit} className="space-y-5" noValidate>
        <Field id="name" label="Your name or business name">
          <Input id="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
        </Field>
        <Field id="email" label="Email">
          <Input id="email" type="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        </Field>
        <Field id="password" label="Password" hint="At least 8 characters.">
          <PasswordInput id="password" value={password} onChange={setPassword} autoComplete="new-password" />
        </Field>
        <ErrorText message={error} />
        <SubmitButton busy={busy}>Sign up free</SubmitButton>
      </form>
    </AuthShell>
  );
}

export function LogInForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const sb = getSupabase();
    if (!sb) return setError(notSetUp);
    setBusy(true);
    setError("");
    const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) return setError(friendlyAuthError(error.message));
    router.push("/app");
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Log in to PaidUp to make quotes and invoices with your saved details."
      footer={
        <>
          <p>
            New to PaidUp?{" "}
            <Link href="/signup" className="font-semibold text-primary underline-offset-4 hover:underline">
              Sign up free
            </Link>
          </p>
          {demoLink}
        </>
      }
    >
      <form onSubmit={submit} className="space-y-5" noValidate>
        <Field id="email" label="Email">
          <Input id="email" type="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        </Field>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link href="/forgot-password" className="inline-flex min-h-11 items-center text-[15px] font-medium text-primary">
              Forgot password?
            </Link>
          </div>
          <PasswordInput id="password" value={password} onChange={setPassword} autoComplete="current-password" />
        </div>
        <ErrorText message={error} />
        <SubmitButton busy={busy}>Log in</SubmitButton>
      </form>
    </AuthShell>
  );
}

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const sb = getSupabase();
    if (!sb) return setError(notSetUp);
    setBusy(true);
    setError("");
    const { error } = await sb.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    if (error) return setError(friendlyAuthError(error.message));
    setSent(true);
  }

  if (sent) {
    return (
      <AuthShell title="Check your email" subtitle={`If an account exists for ${email}, we've sent a link to set a new password.`}>
        <Link href="/login" className="font-semibold text-primary">
          Back to log in
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Forgot your password?"
      subtitle="Enter your email and we'll send you a link to set a new one."
      footer={
        <p>
          <Link href="/login" className="font-semibold text-primary underline-offset-4 hover:underline">
            Back to log in
          </Link>
        </p>
      }
    >
      <form onSubmit={submit} className="space-y-5" noValidate>
        <Field id="email" label="Email">
          <Input id="email" type="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        </Field>
        <ErrorText message={error} />
        <SubmitButton busy={busy}>Send reset link</SubmitButton>
      </form>
    </AuthShell>
  );
}

export function ResetPasswordForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);

  // The link in the email logs you in for a moment so you can set a new password.
  useEffect(() => {
    const sb = getSupabase();
    if (!sb) return;
    const { data } = sb.auth.onAuthStateChange((event, session) => {
      if (session && (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN" || event === "INITIAL_SESSION")) setReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const sb = getSupabase();
    if (!sb) return setError(notSetUp);
    if (password.length < 8) return setError("Please use a password of at least 8 characters.");
    setBusy(true);
    setError("");
    const { error } = await sb.auth.updateUser({ password });
    setBusy(false);
    if (error) return setError(friendlyAuthError(error.message));
    router.push("/app");
  }

  return (
    <AuthShell title="Set a new password" subtitle={ready ? "Choose a new password for your PaidUp account." : "Opening your reset link…"}>
      <form onSubmit={submit} className="space-y-5" noValidate>
        <Field id="password" label="New password" hint="At least 8 characters.">
          <PasswordInput id="password" value={password} onChange={setPassword} autoComplete="new-password" />
        </Field>
        <ErrorText message={error} />
        <SubmitButton busy={busy || !ready}>Save new password</SubmitButton>
      </form>
    </AuthShell>
  );
}
