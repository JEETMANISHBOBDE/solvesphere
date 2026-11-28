"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Info, MessageCircle } from "lucide-react";

import { ProblemGridSkeleton } from "@/components/community/skeletons";
import { ProblemFeedMessage } from "@/components/problems/problem-feed-message";
import { CommunityPulse } from "@/components/sections/community-pulse";
import { Container } from "@/components/shared/container";
import { ProblemCard } from "@/components/shared/problem-card";
import { Button } from "@/components/ui/button";
import { listProblems, type ProblemSummary } from "@/lib/api/problems";
import { formatNumber } from "@/lib/utils";

const views = [
  { id: "recent", label: "Recently shared" },
  { id: "discussed", label: "Most discussed" },
  { id: "solved", label: "Marked solved" },
] as const;

type View = (typeof views)[number]["id"];
type Result = { view: View; items: ProblemSummary[] } | { view: View; error: string };

export function CommunityFeed() {
  const [view, setView] = useState<View>("recent");
  const [result, setResult] = useState<Result | null>(null);
  const [attempt, setAttempt] = useState(0);
  const current = result?.view === view ? result : null;

  useEffect(() => {
    const controller = new AbortController();
    listProblems({
      sort: view === "discussed" ? "discussed" : "newest",
      solved: view === "solved" ? true : undefined,
      limit: 9,
    }, controller.signal).then(({ items }) => {
      if (!controller.signal.aborted) {
        setResult({ view, items: view === "discussed" ? items.filter((item) => item.comment_count > 0) : items });
      }
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setResult({ view, error: error instanceof Error ? error.message : "Try again in a moment." });
    });
    return () => controller.abort();
  }, [view, attempt]);

  return (
    <>
      <Container className="studio-page flex flex-wrap items-end justify-between gap-5">
        <div>
          <h1 className="studio-title animate-fade-up">Solve it together.</h1>
          <p className="studio-lead mt-5">Join a discussion, share a workaround, or pick up a problem that’s still open.</p>
        </div>
        <Button asChild size="lg"><Link href="/problems?status=unsolved">Explore unsolved problems <ArrowUpRight aria-hidden="true" /></Link></Button>
      </Container>
      <CommunityPulse />
      <Container className="py-10 sm:py-14">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Community views">
          {views.map(({ id, label }) => (
            <Button key={id} type="button" variant={view === id ? "default" : "secondary"} aria-pressed={view === id} onClick={() => {
              if (view !== id) { setResult(null); setView(id); }
            }}>{label}</Button>
          ))}
        </div>
        <section aria-label={views.find(({ id }) => id === view)?.label} className="mt-6">
          {!current && <ProblemGridSkeleton />}
          {current && "error" in current && (
            <ProblemFeedMessage icon={Info} title="Community activity couldn’t load" description={current.error} error>
              <Button variant="secondary" onClick={() => { setResult(null); setAttempt(attempt + 1); }}>Try again</Button>
            </ProblemFeedMessage>
          )}
          {current && "items" in current && (current.items.length ? (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {current.items.map((problem) => (
                <div key={problem.id} className="grid content-start gap-2">
                  <ProblemCard problem={problem} />
                  <Link href={`/problems/${problem.id}#discussion`} className="studio-link ml-1 py-2 text-muted-foreground hover:text-primary">
                    <MessageCircle size={16} aria-hidden="true" />
                    {problem.comment_count ? `${formatNumber(problem.comment_count)} ${problem.comment_count === 1 ? "reply" : "replies"}` : "Start the discussion"}
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <ProblemFeedMessage icon={MessageCircle}
              title={view === "solved" ? "No problems have been marked solved" : view === "discussed" ? "No discussions yet" : "No problems shared yet"}
              description="Browse the problem feed or start a discussion by sharing what you’re stuck on.">
              <Button asChild><Link href={view === "recent" ? "/submit" : "/problems"}>{view === "recent" ? "Share a problem" : "Explore problems"}</Link></Button>
            </ProblemFeedMessage>
          ))}
        </section>
      </Container>
    </>
  );
}

