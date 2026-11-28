"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, LoaderCircle } from "lucide-react";

import { useAccount } from "@/components/account/account-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authenticate } from "@/lib/api/account";
import { ApiError } from "@/lib/api/client";

export function SignInForm({ next, register }: { next: string; register: boolean }) {
  const router = useRouter();
  const { account, setAccount } = useAccount();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [verificationEmail, setVerificationEmail] = useState("");
  const switchMode = register ? "sign-in" : "register";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    try {
      const result = await authenticate({
        email: String(values.get("email")).trim(),
        password: String(values.get("password")),
        ...(register ? { display_name: String(values.get("display_name")).trim() } : {}),
      });
      if ("verification_required" in result) {
        setVerificationEmail(result.email);
        setPending(false);
        return;
      }
      setAccount(result);
      router.replace(next);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Try again in a moment.");
      setPending(false);
    }
  }

  if (account) {
    return (
      <div className="studio-panel p-6 sm:p-8">
        <p className="text-muted-foreground">Signed in as {account.display_name}.</p>
        <Button asChild className="mt-5"><Link href={next}>Continue <ArrowUpRight aria-hidden="true" /></Link></Button>
      </div>
    );
  }

  if (verificationEmail) {
    return (
      <section className="studio-panel p-6 sm:p-8">
        <h2 className="font-display text-2xl font-semibold">Verify your email.</h2>
        <p className="mt-3 break-words text-sm leading-relaxed text-muted-foreground">
          Open the verification link for {verificationEmail} and enter your account password to finish.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Button asChild variant="secondary"><Link href="/verify-email">Request a new link</Link></Button>
          <Button type="button" variant="ghost" onClick={() => setVerificationEmail("")}>Back to sign in</Button>
        </div>
      </section>
    );
  }

  return (
    <form method="post" onSubmit={submit} className="studio-panel space-y-5 p-6 sm:p-8">
      {register && (
        <div>
          <label className="studio-label" htmlFor="account-name">Display name</label>
          <Input id="account-name" name="display_name" autoComplete="nickname" minLength={2} maxLength={60} required />
        </div>
      )}
      <div>
        <label className="studio-label" htmlFor="account-email">Email address</label>
        <Input id="account-email" name="email" type="email" autoComplete="email" maxLength={254} required />
      </div>
      <div>
        <label className="studio-label" htmlFor="account-password">Password</label>
        <Input id="account-password" name="password" type="password" autoComplete={register ? "new-password" : "current-password"}
          minLength={register ? 12 : undefined} maxLength={128} aria-describedby={register ? "password-hint" : undefined} required />
        {register && <p id="password-hint" className="mt-2 text-sm text-muted-foreground">Use at least 12 characters.</p>}
        {!register && <Link href="/reset-password" className="mt-2 inline-block text-sm text-primary underline-offset-4 hover:underline">Forgot your password?</Link>}
      </div>
      {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
      <Button className="w-full justify-between" size="lg" disabled={pending}>
        {register ? "Create account" : "Sign in"}
        {pending ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <ArrowUpRight aria-hidden="true" />}
      </Button>
      <p className="text-sm text-muted-foreground">
        {register ? "Already have an account? " : "New to SolveSphere? "}
        <Link href={`/sign-in?mode=${switchMode}&next=${encodeURIComponent(next)}`} className="text-primary underline-offset-4 hover:underline">
          {register ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </form>
  );
}

