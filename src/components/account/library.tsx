"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Bookmark, LogOut } from "lucide-react";

import { useAccount } from "@/components/account/account-provider";
import { BookmarkButton } from "@/components/account/bookmark-button";
import { ProblemCard } from "@/components/shared/problem-card";
import { SolutionCard } from "@/components/shared/solution-card";
import { Container } from "@/components/shared/container";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { signOut, updateSubmission } from "@/lib/api/account";
import type { ProblemRecord } from "@/lib/api/problems";
import { toolsBySlug } from "@/lib/data/solutions";

export function Library() {
  const { account, library, loading, error, refresh, setAccount } = useAccount();
  const [pending, setPending] = useState(false);
  const [resolving, setResolving] = useState<number | null>(null);
  const { push } = useToast();

  async function logout() {
    setPending(true);
    try {
      await signOut();
      setAccount(null);
    } catch (error) {
      push({ title: "Couldn’t sign out", description: error instanceof Error ? error.message : undefined, variant: "error" });
    } finally {
      setPending(false);
    }
  }

  async function resolve(problem: ProblemRecord) {
    setResolving(problem.id);
    try {
      const updated = await updateSubmission(problem.id, problem.status === "solved" ? "open" : "solved");
      push({ title: updated.status === "solved" ? "Problem marked solved" : "Problem reopened", variant: "success" });
      refresh();
    } catch (error) {
      push({ title: "Couldn’t update the status", description: error instanceof Error ? error.message : undefined, variant: "error" });
    } finally {
      setResolving(null);
    }
  }

  const savedTools = library?.tools.flatMap((slug) => toolsBySlug.get(slug) ?? []) ?? [];
  return (
    <Container className="studio-page">
      <header className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <h1 className="studio-title">My library.</h1>
          <p className="studio-lead mt-4">{account ? `Saved tools, problems, and submissions for ${account.display_name}.` : "Pick up where you left off."}</p>
          {account && (
            <p className="mt-3 text-sm text-muted-foreground">
              {account.email_verified ? "Email verified." : <Link href="/verify-email" className="text-primary underline-offset-4 hover:underline">Verify your email</Link>}
            </p>
          )}
        </div>
        {account && <Button type="button" variant="secondary" onClick={logout} disabled={pending || resolving !== null}><LogOut aria-hidden="true" />Sign out</Button>}
      </header>
      {loading && <p role="status" className="mt-10 text-muted-foreground">Loading your library…</p>}
      {error && (
        <div className="studio-panel mt-10 p-6">
          <p role="alert" className="text-sm text-rose-300">{error}</p>
          <Button type="button" variant="secondary" className="mt-4" onClick={refresh}>Try again</Button>
        </div>
      )}
      {!loading && !error && !account && (
        <div className="studio-panel mt-10 p-6">
          <Bookmark className="mb-3 size-6 text-primary" aria-hidden="true" />
          <h2 className="font-display text-2xl font-bold">Keep what matters close.</h2>
          <p className="mt-3 text-muted-foreground">Sign in to view and manage your saved problems and tools.</p>
          <Button asChild className="mt-5"><Link href="/sign-in">Sign in <ArrowUpRight aria-hidden="true" /></Link></Button>
        </div>
      )}
      {library && (
        <div className="mt-12 space-y-12">
          <section>
            <h2 className="font-display text-3xl font-bold">My submissions</h2>
            {library.submissions.length ? (
              <div className="mt-5 grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
                {library.submissions.map((problem) => (
                  <div key={problem.id} className="grid gap-2">
                    <ProblemCard problem={problem} />
                    <Button type="button" variant="secondary" disabled={loading || pending || resolving !== null} onClick={() => resolve(problem)}>
                      {problem.status === "solved" ? "Reopen problem" : "Mark solved"}
                    </Button>
                  </div>
                ))}
              </div>
            ) : <Link href="/submit" className="studio-link mt-4 text-primary">Share a problem <ArrowUpRight size={16} aria-hidden="true" /></Link>}
          </section>
          <section>
            <h2 className="font-display text-3xl font-bold">Saved problems</h2>
            {library.problems.length ? (
              <div className="mt-5 grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
                {library.problems.map((problem) => (
                  <div key={problem.id} className="grid gap-2">
                    <ProblemCard problem={problem} />
                    <BookmarkButton entry={{ problem }} label="problem" returnTo="/account" />
                  </div>
                ))}
              </div>
            ) : <Link href="/problems" className="studio-link mt-4 text-primary">Explore problems to save <ArrowUpRight size={16} aria-hidden="true" /></Link>}
          </section>
          <section>
            <h2 className="font-display text-3xl font-bold">Saved tools</h2>
            {savedTools.length ? (
              <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {savedTools.map((tool) => <SolutionCard key={tool.slug} tool={tool} returnTo="/account" />)}
              </div>
            ) : <Link href="/solutions" className="studio-link mt-4 text-primary">Browse the tool directory <ArrowUpRight size={16} aria-hidden="true" /></Link>}
          </section>
        </div>
      )}
    </Container>
  );
}

