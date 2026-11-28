"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import { ArrowUpRight, CircleCheck, LoaderCircle, Mail } from "lucide-react";

import { useAccount } from "@/components/account/account-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { completeAccountEmail, getAccountEmailStatus, requestAccountEmail, type AccountEmailMode } from "@/lib/api/account";

function onHashChange(callback: () => void) {
  window.addEventListener("hashchange", callback);
  return () => window.removeEventListener("hashchange", callback);
}

function getLinkToken() {
  const token = new URLSearchParams(window.location.hash.slice(1)).get("token") ?? "";
  return /^[A-Za-z0-9_-]{43}$/.test(token) ? token : "";
}

const options = {
  verify: {
    path: "/verify-email",
    requestLabel: "Send verification link",
    passwordLabel: "Account password",
    confirmLabel: "Verify email",
    success: "Email verified.",
    next: "You can now sign in with your account password.",
  },
  reset: {
    path: "/reset-password",
    requestLabel: "Send reset link",
    passwordLabel: "New password",
    confirmLabel: "Update password",
    success: "Password updated.",
    next: "Sign in again with your new password.",
  },
} as const;

type EmailResult = { kind: "requested" } | { kind: "completed"; token: string };

export function AccountEmailForm({ mode }: { mode: AccountEmailMode }) {
  const token = useSyncExternalStore<string | null>(onHashChange, getLinkToken, () => null);
  const { account, refresh } = useAccount();
  const [available, setAvailable] = useState<boolean | null>(null);
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<EmailResult | null>(null);
  const [error, setError] = useState("");
  const copy = options[mode];

  useEffect(() => {
    if (token !== "") return;
    const controller = new AbortController();
    getAccountEmailStatus(controller.signal).then(({ available }) => {
      if (!controller.signal.aborted) setAvailable(available);
    }).catch(() => {});
    return () => controller.abort();
  }, [token]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const password = String(values.get("password") ?? "");
    setError("");
    if (token && mode === "reset" && password !== values.get("confirm")) {
      setError("Enter the same password in both fields.");
      return;
    }

    setPending(true);
    try {
      if (token) {
        await completeAccountEmail(token, password, mode);
        setResult({ kind: "completed", token });
        window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
        refresh();
      } else {
        await requestAccountEmail(String(values.get("email") ?? "").trim(), mode);
        setResult({ kind: "requested" });
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : "Try again in a moment.");
    } finally {
      setPending(false);
    }
  }

  if (token === null) {
    return <p role="status" className="studio-panel p-6 text-sm text-muted-foreground">Opening account email settings…</p>;
  }

  const completed = result?.kind === "completed" && (!token || token === result.token);
  const requested = result?.kind === "requested" && !token;
  if (completed || requested) {
    const Icon = completed ? CircleCheck : Mail;
    return (
      <section className="studio-panel p-6 sm:p-8" aria-live="polite">
        <Icon className="mb-4 size-7 text-primary" aria-hidden="true" />
        <h2 className="font-display text-2xl font-semibold">{completed ? copy.success : "Check your email."}</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          {completed ? copy.next : "If your account is eligible, you’ll receive a link. Use the newest message."}
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Button asChild><Link href="/sign-in">Sign in <ArrowUpRight aria-hidden="true" /></Link></Button>
          {!completed && <Button type="button" variant="ghost" onClick={() => setResult(null)}>Try another address</Button>}
        </div>
      </section>
    );
  }

  return (
    <form key={token} method="post" onSubmit={submit} className="studio-panel space-y-5 p-6 sm:p-8">
      {token ? (
        <>
          <div>
            <label className="studio-label" htmlFor="email-action-password">{copy.passwordLabel}</label>
            <Input id="email-action-password" name="password" type="password"
              autoComplete={mode === "reset" ? "new-password" : "current-password"}
              minLength={mode === "reset" ? 12 : undefined} maxLength={128} required />
          </div>
          {mode === "reset" && (
            <div>
              <label className="studio-label" htmlFor="email-action-confirm">Confirm new password</label>
              <Input id="email-action-confirm" name="confirm" type="password" autoComplete="new-password" minLength={12} maxLength={128} required />
              <p className="mt-2 text-sm text-muted-foreground">Use at least 12 characters. Updating your password signs you out on all devices.</p>
            </div>
          )}
        </>
      ) : (
        <div>
          <label className="studio-label" htmlFor="email-action-address">Email address</label>
          <Input id="email-action-address" name="email" type="email" autoComplete="email"
            defaultValue={account?.email} maxLength={254} required />
          {available === false && <p role="status" className="mt-2 text-sm text-muted-foreground">Account email is unavailable on this server.</p>}
        </div>
      )}
      {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
      <Button className="w-full justify-between" size="lg" disabled={pending || (!token && available === false)}>
        {token ? copy.confirmLabel : copy.requestLabel}
        {pending ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <ArrowUpRight aria-hidden="true" />}
      </Button>
      <Link href={token ? copy.path : "/sign-in"} className="inline-block text-sm text-primary underline-offset-4 hover:underline">
        {token ? "Request a new link" : "Back to sign in"}
      </Link>
    </form>
  );
}

