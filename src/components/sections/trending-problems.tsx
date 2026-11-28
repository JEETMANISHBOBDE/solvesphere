"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ClipboardList, Info } from "lucide-react";

import { ProblemGridSkeleton } from "@/components/community/skeletons";
import { ProblemFeedMessage } from "@/components/problems/problem-feed-message";
import { Container } from "@/components/shared/container";
import { ProblemCard } from "@/components/shared/problem-card";
import { Button } from "@/components/ui/button";
import { listProblems, type ProblemRecord } from "@/lib/api/problems";

type TrendingResult =
  | { items: ProblemRecord[] }
  | { error: string };

export function TrendingProblemsSection() {
  const [result, setResult] = useState<TrendingResult | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    listProblems({ sort: "newest", limit: 6 }, controller.signal)
      .then(({ items }) => {
        if (!controller.signal.aborted) setResult({ items });
      })
      .catch((caught: unknown) => {
        if (!controller.signal.aborted) {
          setResult({ error: caught instanceof Error ? caught.message : "Try loading the problems again." });
        }
      });

    return () => controller.abort();
  }, [attempt]);

  function retry() {
    setResult(null);
    setAttempt((value) => value + 1);
  }

  const items = result && "items" in result ? result.items : null;
  const error = result && "error" in result ? result.error : null;

  return (
    <section
      id="trending"
      className="studio-section"
    >
      <Container>
        <div className="studio-reveal flex flex-wrap items-end justify-between gap-5">
          <h2 className="studio-section-heading">Recently shared.</h2>
          <Link href="/problems" className="studio-link text-primary">Explore all problems <ArrowUpRight size={17} aria-hidden="true" /></Link>
        </div>

        <div className="mt-10" aria-live="polite">
          {!result && <ProblemGridSkeleton className="sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:gap-5" />}
          {error && (
            <ProblemFeedMessage icon={Info} title="Recent problems are unavailable" description={error} error>
              <Button type="button" variant="secondary" onClick={retry}>Try again</Button>
            </ProblemFeedMessage>
          )}
          {items?.length === 0 && (
            <ProblemFeedMessage
              icon={ClipboardList}
              title="Be the first to share a problem"
              description="Tell us what keeps getting in your way. Someone else may be facing the same challenge."
            >
              <Button asChild>
                <Link href="/submit">Submit a problem</Link>
              </Button>
            </ProblemFeedMessage>
          )}
          {items && items.length > 0 && (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 2xl:gap-5">
              {items.map((problem) => <ProblemCard key={problem.id} problem={problem} />)}
            </div>
          )}
        </div>
      </Container>
    </section>
  );
}
