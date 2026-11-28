"use client";

import { useState, type MouseEvent } from "react";
import { ArrowUp, LoaderCircle } from "lucide-react";

import { useToast } from "@/components/ui/toast";
import { setProblemVote } from "@/lib/api/community";
import { getParticipantId } from "@/lib/participant";
import { cn, formatNumber } from "@/lib/utils";

interface UpvoteButtonProps {
  problemId: number;
  initialCount: number;
  initialUpvoted: boolean;
  size?: "sm" | "lg";
  className?: string;
  onChange: (count: number, upvoted: boolean) => void;
}

export function UpvoteButton({
  problemId,
  initialCount,
  initialUpvoted,
  size = "sm",
  className,
  onChange,
}: UpvoteButtonProps) {
  const toast = useToast();
  const [optimistic, setOptimistic] = useState<{
    count: number;
    upvoted: boolean;
  } | null>(null);
  const [pending, setPending] = useState(false);

  const count = optimistic?.count ?? initialCount;
  const upvoted = optimistic?.upvoted ?? initialUpvoted;

  async function handleClick(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();

    if (pending) return;

    const participantId = getParticipantId();
    if (!participantId) {
      toast.push({
        variant: "error",
        title: "Could not identify this browser",
        description: "Enable local storage and try again.",
      });
      return;
    }

    const previousCount = count;
    const previousUpvoted = upvoted;
    const next = !previousUpvoted;

    setPending(true);
    setOptimistic({
      count: Math.max(0, previousCount + (next ? 1 : -1)),
      upvoted: next,
    });

    try {
      const result = await setProblemVote(problemId, next, participantId);
      onChange(result.upvote_count, result.upvoted);
      setOptimistic(null);
      toast.push({
        variant: "success",
        title: next ? "Upvote added" : "Upvote removed",
        description: next
          ? "This problem will rank higher in popular sorting."
          : "Your vote was removed.",
      });
    } catch (error) {
      setOptimistic(null);
      toast.push({
        variant: "error",
        title: "Vote not saved",
        description:
          error instanceof Error ? error.message : "Please try again.",
      });
    } finally {
      setPending(false);
    }
  }

  if (size === "lg") {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-pressed={upvoted}
        disabled={pending}
        className={cn(
          "flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3.5 text-left transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-ring/60 disabled:cursor-wait",
          upvoted
            ? "border-brand-indigo/45 bg-brand-indigo/12 text-indigo-100"
            : "border-white/10 bg-white/[0.03] text-foreground hover:border-white/20 hover:bg-white/[0.06]",
          className,
        )}
      >
        <span className="flex items-center gap-2.5">
          <span
            className={cn(
              "grid size-9 place-items-center rounded-full border transition-colors",
              upvoted
                ? "border-brand-indigo/50 bg-brand-indigo text-white"
                : "border-white/12 bg-white/[0.04] text-muted-foreground",
            )}
          >
            {pending ? (
              <LoaderCircle
                className="size-4 animate-spin"
                aria-hidden="true"
              />
            ) : (
              <ArrowUp className="size-4" aria-hidden="true" />
            )}
          </span>
          <span>
            <span className="block text-sm font-semibold">
              {upvoted ? "Upvoted" : "Upvote this problem"}
            </span>
            <span className="block text-[11px] text-muted-foreground">
              {formatNumber(count)}{" "}
              {count === 1 ? "person finds this important" : "people find this important"}
            </span>
          </span>
        </span>
        <span className="font-display text-xl font-semibold tabular-nums">
          {formatNumber(count)}
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={upvoted}
      aria-label={`${upvoted ? "Remove upvote" : "Upvote"} (${count})`}
      disabled={pending}
      className={cn(
        "pointer-events-auto inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/60 disabled:cursor-wait",
        upvoted
          ? "border-brand-indigo/45 bg-brand-indigo/12 text-indigo-100"
          : "border-white/10 bg-white/[0.03] text-muted-foreground hover:border-white/20 hover:bg-white/[0.06] hover:text-foreground",
        className,
      )}
    >
      {pending ? (
        <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
      ) : (
        <ArrowUp
          className={cn("size-3.5", upvoted && "fill-current")}
          aria-hidden="true"
        />
      )}
      <span className="tabular-nums">{formatNumber(count)}</span>
    </button>
  );
}
