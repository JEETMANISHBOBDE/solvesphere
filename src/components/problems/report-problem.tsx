"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Flag } from "lucide-react";

import { useAccount } from "@/components/account/account-provider";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { signInPath } from "@/lib/api/account";
import { apiRequest } from "@/lib/api/client";

export function ReportProblem({ problemId }: { problemId: number }) {
  const { account } = useAccount();
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      await apiRequest<void>(`/api/problems/${problemId}/reports`, {
        method: "POST", session: true, body: { reason: form.get("reason"), details: form.get("details") },
      });
      setSent(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Couldn’t send your report.");
    } finally {
      setPending(false);
    }
  }

  if (sent) return <p role="status" className="text-sm text-primary">Report received for review.</p>;

  return (
    <details className="rounded-lg border border-border px-3 py-2">
      <summary className="flex min-h-8 cursor-pointer list-none items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground">
        <Flag size={16} aria-hidden="true" /> Report problem
      </summary>
      {account ? (
        <form onSubmit={submit} className="mt-3 space-y-3">
          <div>
            <label htmlFor="report-reason" className="studio-label">Reason</label>
            <Select id="report-reason" name="reason" defaultValue="" required>
              <option value="" disabled>Choose a reason</option>
              <option value="personal_information">Personal information</option>
              <option value="spam">Spam</option>
              <option value="harassment">Harassment</option>
              <option value="other">Other</option>
            </Select>
          </div>
          <div>
            <label htmlFor="report-details" className="studio-label">Details (optional)</label>
            <Textarea id="report-details" name="details" rows={3} maxLength={500} />
          </div>
          {error && <p role="alert" className="text-xs text-rose-300">{error}</p>}
          <Button type="submit" variant="secondary" disabled={pending}>{pending ? "Sending…" : "Send report"}</Button>
        </form>
      ) : (
        <Link href={signInPath(`/problems/${problemId}`)} className="studio-link my-2 text-primary">Sign in to report</Link>
      )}
    </details>
  );
}

