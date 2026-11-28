"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowUpRight, LoaderCircle, ScanSearch } from "lucide-react";

import { useAccount } from "@/components/account/account-provider";
import { SolutionCard } from "@/components/shared/solution-card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { signInPath } from "@/lib/api/account";
import { getProblem } from "@/lib/api/problems";
import { getRecommendationStatus, requestRecommendations, type Recommendations } from "@/lib/api/recommendations";
import { toolsBySlug } from "@/lib/data/solutions";

export function RecommendationPanel({ from }: { from?: number }) {
  const { account, loading } = useAccount();
  const [available, setAvailable] = useState<boolean | null>(null);
  const [description, setDescription] = useState("");
  const [source, setSource] = useState("");
  const [sourceError, setSourceError] = useState("");
  const [result, setResult] = useState<Recommendations | null>(null);
  const [statusError, setStatusError] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const dirty = useRef(false);
  const returnTo = from ? `/solutions?from=${from}#recommendations` : "/solutions#recommendations";

  useEffect(() => {
    const controller = new AbortController();
    getRecommendationStatus(controller.signal).then(({ available }) => {
      if (!controller.signal.aborted) setAvailable(available);
    }).catch(() => {
      if (!controller.signal.aborted) setStatusError("Couldn’t check AI availability. You can still browse the directory.");
    });
    if (from) {
      getProblem(from, null, controller.signal).then((problem) => {
        if (controller.signal.aborted) return;
        setSource(problem.title);
        if (!dirty.current) setDescription(`${problem.title}\n\n${problem.description}`.slice(0, 1600));
      }).catch(() => {
        if (!controller.signal.aborted) setSourceError("Couldn’t load that problem. You can describe it below.");
      });
    }
    return () => controller.abort();
  }, [from]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const brief = description.trim();
    if (brief.length < 24) {
      setError("Describe the task in at least 24 characters.");
      return;
    }
    setError("");
    setResult(null);
    setPending(true);
    try {
      setResult(await requestRecommendations(brief));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Couldn’t load recommendations.");
    } finally {
      setPending(false);
    }
  }

  if (available === false || statusError) {
    return (
      <section id="recommendations" className="studio-panel mt-9 flex scroll-mt-24 flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <ScanSearch className="mt-1 size-5 shrink-0 text-primary" aria-hidden="true" />
          <div>
            <h2 className="font-display text-lg font-semibold">AI recommendations</h2>
            <p role="status" className="mt-1 text-sm leading-relaxed text-muted-foreground">
              {statusError || "AI recommendations are currently unavailable. The directory is open."}
            </p>
            {source && <p className="mt-2 text-sm text-primary">Based on <Link className="underline" href={`/problems/${from}`}>{source}</Link></p>}
          </div>
        </div>
        <Link className="studio-link text-primary" href="#directory">Browse the directory <ArrowUpRight size={16} aria-hidden="true" /></Link>
      </section>
    );
  }

  return (
    <section id="recommendations" className="mt-10 scroll-mt-24">
      <div className="studio-panel grid gap-5 p-5 sm:p-8 lg:grid-cols-[.85fr_1.15fr] lg:gap-12">
        <div>
          <ScanSearch className="mb-4 size-6 text-primary" aria-hidden="true" />
          <h2 className="font-display text-2xl font-bold sm:text-3xl">Ask for a shortlist.</h2>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">Describe the job you need to do. AI can compare tools in this directory and explain why each might fit.</p>
          {source && <p className="mt-4 text-sm text-primary">Based on <Link className="underline" href={`/problems/${from}`}>{source}</Link></p>}
          {sourceError && <p role="status" className="mt-4 text-sm text-muted-foreground">{sourceError}</p>}
        </div>
        <form onSubmit={submit} className="space-y-3">
            <label className="studio-label" htmlFor="recommendation-brief">What are you trying to do?</label>
            <Textarea id="recommendation-brief" className="min-h-32 text-base"
              placeholder="I coordinate shifts for a small team, and changes keep getting lost in group chats…"
              rows={4} maxLength={1600} minLength={24} required value={description}
              onChange={(event) => { dirty.current = true; setDescription(event.target.value); }} />
            <p className="text-xs leading-relaxed text-muted-foreground">Submitting sends this text to OpenAI. Leave out names, passwords, and private information.</p>
            {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
            {account ? (
              <Button disabled={pending || available !== true} className="mt-1">
                {pending && <LoaderCircle className="animate-spin" aria-hidden="true" />}
                {pending ? "Comparing tools…" : "Get recommendations"}
              </Button>
            ) : (
              <Button asChild variant="secondary" className="mt-1">
                <Link href={signInPath(returnTo)}>{loading ? "Open sign in" : "Sign in for recommendations"} <ArrowUpRight aria-hidden="true" /></Link>
              </Button>
            )}
        </form>
      </div>
      {result && (
        <div className="mt-7 animate-fade-up">
          <h3 className="font-display text-xl font-semibold">{result.tools.length ? "Your shortlist" : "No clear fit in the directory"}</h3>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground" role="status">{result.summary}</p>
          <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {result.tools.map((match) => {
              const tool = toolsBySlug.get(match.slug);
              return tool && <SolutionCard key={tool.slug} tool={tool} match={match} returnTo={returnTo} />;
            })}
          </div>
          {!result.tools.length && (
            <Link href={from ? `/problems/${from}#discussion` : "/submit"} className="studio-link mt-3 text-primary">
              {from ? "Ask the community" : "Share your problem"} <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          )}
        </div>
      )}
    </section>
  );
}

