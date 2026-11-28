"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUp,
  CalendarDays,
  Clock,
  Gauge,
  Info,
  Lock,
  MessageCircle,
  RotateCw,
  ScanSearch,
  ThumbsUp,
  Users,
} from "lucide-react";

import { CommentSection } from "@/components/community/comment-section";
import { BookmarkButton } from "@/components/account/bookmark-button";
import type { CommentPatch } from "@/components/community/comment-item";
import { ProblemDetailSkeleton } from "@/components/community/skeletons";
import { StatusBadge } from "@/components/community/status-badge";
import { UpvoteButton } from "@/components/community/upvote-button";
import { ProblemShare } from "@/components/problems/problem-share";
import { RelatedProblems } from "@/components/problems/related-problems";
import { ReportProblem } from "@/components/problems/report-problem";
import { Container } from "@/components/shared/container";
import { Button } from "@/components/ui/button";
import {
  getComments,
  getProblemStats,
  type CommunityComment,
  type ProblemStats,
} from "@/lib/api/community";
import { ApiError } from "@/lib/api/client";
import { getProblem, type ProblemSummary } from "@/lib/api/problems";
import {
  CATEGORY_META,
  DESIRED_SOLUTION_LABELS,
  FREQUENCY_LABELS,
  SEVERITY_META,
  formatProblemDate,
} from "@/lib/community";
import { getParticipantId } from "@/lib/participant";
import { cn, formatNumber } from "@/lib/utils";

function updateCommentTree(
  comments: CommunityComment[],
  commentId: number,
  patch: CommentPatch,
): CommunityComment[] {
  return comments.map((comment) => {
    if (comment.id === commentId) {
      return { ...comment, ...patch };
    }
    if (comment.replies.length > 0) {
      return {
        ...comment,
        replies: updateCommentTree(comment.replies, commentId, patch),
      };
    }
    return comment;
  });
}

function DetailRow({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon?: typeof Users;
}) {
  return (
    <div className="flex gap-3">
      {Icon ? (
        <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg border border-white/[0.07] bg-white/[0.03]">
          <Icon className="size-3.5 text-brand-indigo" aria-hidden="true" />
        </span>
      ) : null}
      <div className="min-w-0">
        <dt className="text-xs font-semibold text-muted-foreground">
          {label}
        </dt>
        <dd className="mt-1 break-words text-sm leading-relaxed text-foreground/90">
          {value}
        </dd>
      </div>
    </div>
  );
}

export function ProblemDetail({ problemId }: { problemId: number }) {
  const [problem, setProblem] = useState<ProblemSummary | null>(null);
  const [stats, setStats] = useState<ProblemStats | null>(null);
  const [comments, setComments] = useState<CommunityComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [commentsLoading, setCommentsLoading] = useState(true);
  const [commentsError, setCommentsError] = useState<string | null>(null);
  const [commentsKey, setCommentsKey] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const participantId = getParticipantId();

    getProblem(problemId, participantId, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setProblem(data);
      })
      .catch((caught) => {
        if (controller.signal.aborted) return;
        if (caught instanceof ApiError && caught.status === 404) {
          setNotFound(true);
          return;
        }
        setError(
          caught instanceof Error
            ? caught.message
            : "We couldn’t load this problem.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [problemId, reloadKey]);

  const loadedId = problem?.id;

  useEffect(() => {
    if (loadedId === undefined) return;
    const controller = new AbortController();

    getProblemStats(loadedId, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setStats(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setStats(null);
      });

    return () => controller.abort();
  }, [loadedId]);

  useEffect(() => {
    if (loadedId === undefined) return;
    const controller = new AbortController();

    getComments(loadedId, getParticipantId(), controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setComments(data);
      })
      .catch((caught) => {
        if (caught instanceof DOMException && caught.name === "AbortError") {
          return;
        }
        setCommentsError(
          caught instanceof Error
            ? caught.message
            : "We couldn’t load the discussion.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setCommentsLoading(false);
      });

    return () => controller.abort();
  }, [loadedId, commentsKey]);

  function retryLoad() {
    setLoading(true);
    setError(null);
    setNotFound(false);
    setReloadKey((key) => key + 1);
  }

  function refreshComments() {
    setCommentsKey((key) => key + 1);
  }

  function retryComments() {
    setCommentsLoading(true);
    setCommentsError(null);
    setCommentsKey((key) => key + 1);
  }

  function handleCommentCreated() {
    refreshComments();
    setProblem((current) =>
      current
        ? { ...current, comment_count: current.comment_count + 1 }
        : current,
    );
    setStats((current) =>
      current ? { ...current, comments: current.comments + 1 } : current,
    );
  }

  function handleCommentUpdated(commentId: number, patch: CommentPatch) {
    setComments((current) => updateCommentTree(current, commentId, patch));
  }

  function handleHelpfulChange(delta: number) {
    setStats((current) =>
      current
        ? {
            ...current,
            helpful_marks: Math.max(0, current.helpful_marks + delta),
          }
        : current,
    );
  }

  if (loading) {
    return (
      <Container className="py-[clamp(2.5rem,5vw,4rem)]">
        <ProblemDetailSkeleton />
      </Container>
    );
  }

  if (notFound) {
    return (
      <Container className="py-[clamp(3rem,7vw,6rem)]">
        <div className="mx-auto max-w-lg rounded-3xl border border-white/[0.08] bg-white/[0.02] px-6 py-14 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl border border-white/10 bg-white/[0.04]">
            <Info className="size-5 text-brand-indigo" aria-hidden="true" />
          </span>
          <h1 className="mt-5 font-display text-2xl font-semibold">
            Problem not found
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            The link may be incorrect or the problem may have been removed.
          </p>
          <Button asChild className="mt-6">
            <Link href="/problems">Back to Explore Problems</Link>
          </Button>
        </div>
      </Container>
    );
  }

  if (error || !problem) {
    return (
      <Container className="py-[clamp(3rem,7vw,6rem)]">
        <div className="mx-auto max-w-lg rounded-3xl border border-rose-400/20 bg-rose-400/[0.04] px-6 py-14 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl border border-rose-400/25 bg-rose-400/10">
            <Info className="size-5 text-rose-300" aria-hidden="true" />
          </span>
          <h1 className="mt-5 font-display text-2xl font-semibold">
            We couldn’t load this problem
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {error ?? "Please try again in a moment."}
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <Button
              type="button"
              onClick={retryLoad}
            >
              <RotateCw className="size-4" aria-hidden="true" />
              Try again
            </Button>
            <Button asChild variant="secondary">
              <Link href="/problems">Back to Explore Problems</Link>
            </Button>
          </div>
        </div>
      </Container>
    );
  }

  const category = CATEGORY_META[problem.category] ?? CATEGORY_META.other;
  const severity = SEVERITY_META[problem.severity] ?? SEVERITY_META.moderate;

  return (
    <section className="relative isolate overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
      >
        <div className="absolute inset-x-0 top-0 h-[380px] bg-[radial-gradient(ellipse_60%_60%_at_50%_0%,rgba(189,217,147,0.08),transparent_70%)]" />
        <div className="bg-grid mask-fade-edges absolute inset-x-0 top-0 h-[420px] opacity-20" />
      </div>

      <Container className="pt-8 pb-[clamp(4rem,6vw,7rem)]">
        <Button asChild variant="ghost" className="-ml-4">
          <Link href="/problems">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to Explore Problems
          </Link>
        </Button>

        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_22rem] xl:gap-8">
          <div className="min-w-0 lg:col-start-1 lg:row-start-1">
            <article className="studio-panel p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={problem.status} />
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                  <span
                    className={cn("size-1.5 rounded-full", category.dot)}
                    aria-hidden="true"
                  />
                  {category.label}
                </span>
              </div>

              <h1 className="mt-5 font-display text-[clamp(1.8rem,1.3rem+1.9vw,2.9rem)] leading-[1.1] font-semibold tracking-tight break-words text-balance">
                {problem.title}
              </h1>

              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
                <time dateTime={problem.created_at} className="inline-flex items-center gap-1.5">
                  <CalendarDays className="size-3.5" aria-hidden="true" />
                  {formatProblemDate(problem.created_at)}
                </time>
                {problem.is_anonymous && (
                  <span className="inline-flex items-center gap-1.5">
                    <Lock className="size-3.5" aria-hidden="true" />
                    Submitted anonymously
                  </span>
                )}
              </div>

              <p className="mt-6 text-base leading-relaxed break-words whitespace-pre-line text-muted-foreground">
                {problem.description}
              </p>

              <dl className="mt-7 grid gap-5 border-t border-white/[0.07] pt-6 sm:grid-cols-2">
                <DetailRow
                  label="Who experiences this"
                  value={problem.target_audience}
                  icon={Users}
                />
                <DetailRow
                  label="How often it happens"
                  value={FREQUENCY_LABELS[problem.frequency]}
                  icon={Clock}
                />
                <DetailRow
                  label="Severity and impact"
                  value={severity.label}
                  icon={Gauge}
                />
                <DetailRow
                  label="Desired solution"
                  value={DESIRED_SOLUTION_LABELS[problem.desired_solution]}
                  icon={ThumbsUp}
                />
              </dl>

              <div className="mt-6 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
                <h2 className="text-sm font-semibold">Solutions already attempted</h2>
                <p className="mt-2 text-sm leading-relaxed break-words whitespace-pre-line text-muted-foreground">
                  {problem.attempted_solutions.trim() || "No attempted solutions were shared."}
                </p>
              </div>
            </article>
          </div>

          <aside className="space-y-4 lg:sticky lg:top-28 lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <div className="space-y-3 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4">
              <Button asChild className="w-full">
                <Link href={`/solutions?from=${problem.id}#recommendations`}><ScanSearch aria-hidden="true" />Find tools for this problem</Link>
              </Button>
              <BookmarkButton entry={{ problem }} label="problem" returnTo={`/problems/${problem.id}`} />
              <ProblemShare id={problem.id} title={problem.title} />
              <Button asChild variant="secondary" className="w-full">
                <Link href="/submit">Share a similar problem</Link>
              </Button>
              <ReportProblem problemId={problem.id} />
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4">
              <UpvoteButton
                size="lg"
                problemId={problem.id}
                initialCount={problem.upvote_count}
                initialUpvoted={problem.has_upvoted}
                onChange={(count, upvoted) =>
                  setProblem((current) =>
                    current
                      ? {
                          ...current,
                          upvote_count: count,
                          has_upvoted: upvoted,
                        }
                      : current,
                  )
                }
              />
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5">
              <h2 className="font-display text-sm font-semibold">
                Community signals
              </h2>
              <dl className="mt-4 space-y-3">
                <div className="flex items-center justify-between text-[13px]">
                  <dt className="flex items-center gap-2 text-muted-foreground">
                    <ArrowUp className="size-3.5" aria-hidden="true" />
                    Upvotes
                  </dt>
                  <dd className="font-medium text-foreground tabular-nums">
                    {formatNumber(problem.upvote_count)}
                  </dd>
                </div>
                <div className="flex items-center justify-between text-[13px]">
                  <dt className="flex items-center gap-2 text-muted-foreground">
                    <MessageCircle className="size-3.5" aria-hidden="true" />
                    Comments
                  </dt>
                  <dd className="font-medium text-foreground tabular-nums">
                    {formatNumber(problem.comment_count)}
                  </dd>
                </div>
                <div className="flex items-center justify-between text-[13px]">
                  <dt className="flex items-center gap-2 text-muted-foreground">
                    <ThumbsUp className="size-3.5" aria-hidden="true" />
                    Helpful marks
                  </dt>
                  <dd className="font-medium text-foreground tabular-nums">
                    {stats ? formatNumber(stats.helpful_marks) : "—"}
                  </dd>
                </div>
              </dl>
            </div>

            <RelatedProblems category={problem.category} problemId={problem.id} />
          </aside>
          <div id="discussion" className="min-w-0 scroll-mt-24 lg:col-start-1 lg:row-start-2">
            <CommentSection
              problemId={problem.id}
              comments={comments}
              count={problem.comment_count}
              loading={commentsLoading}
              error={commentsError}
              onCommentCreated={handleCommentCreated}
              onCommentUpdated={handleCommentUpdated}
              onHelpfulChange={handleHelpfulChange}
              onRetry={retryComments}
            />
          </div>
        </div>
      </Container>
    </section>
  );
}
