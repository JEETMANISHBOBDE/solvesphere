"use client";

import { Info, MessageCircle, RotateCw } from "lucide-react";

import { CommentForm } from "@/components/community/comment-form";
import {
  CommentItem,
  type CommentPatch,
} from "@/components/community/comment-item";
import { CommentsSkeleton } from "@/components/community/skeletons";
import { Button } from "@/components/ui/button";
import type { CommunityComment } from "@/lib/api/community";
import { formatNumber } from "@/lib/utils";

interface CommentSectionProps {
  problemId: number;
  comments: CommunityComment[];
  count: number;
  loading: boolean;
  error: string | null;
  onCommentCreated: () => void;
  onCommentUpdated: (commentId: number, patch: CommentPatch) => void;
  onHelpfulChange: (delta: number) => void;
  onRetry: () => void;
}

export function CommentSection({
  problemId,
  comments,
  count,
  loading,
  error,
  onCommentCreated,
  onCommentUpdated,
  onHelpfulChange,
  onRetry,
}: CommentSectionProps) {
  return (
    <section
      aria-labelledby="discussion-heading"
      className="rounded-3xl border border-white/[0.08] bg-card/30 p-5 backdrop-blur-sm sm:p-6 lg:p-7"
    >
      <div className="flex items-center justify-between gap-3">
        <h2
          id="discussion-heading"
          className="flex items-center gap-2 font-display text-xl font-semibold"
        >
          Discussion
          <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] font-medium text-muted-foreground tabular-nums">
            {formatNumber(count)}
          </span>
        </h2>
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
        Practical experience is welcome here. What did you try, what worked, and
        what should the next person know?
      </p>

      <div className="mt-5">
        <CommentForm problemId={problemId} onCreated={onCommentCreated} />
      </div>

      <div className="mt-7">
        {loading ? (
          <CommentsSkeleton />
        ) : error ? (
          <div className="rounded-2xl border border-rose-400/20 bg-rose-400/[0.05] p-6 text-center">
            <Info className="mx-auto size-5 text-rose-300" aria-hidden="true" />
            <p className="mt-3 text-sm text-rose-100">{error}</p>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="mt-4"
              onClick={onRetry}
            >
              <RotateCw className="size-3.5" aria-hidden="true" />
              Reload discussion
            </Button>
          </div>
        ) : comments.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.015] px-6 py-10 text-center">
            <span className="mx-auto grid size-11 place-items-center rounded-2xl border border-white/10 bg-white/[0.03]">
              <MessageCircle
                className="size-5 text-brand-indigo"
                aria-hidden="true"
              />
            </span>
            <h3 className="mt-4 font-display text-base font-semibold">
              No contributions yet
            </h3>
            <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-muted-foreground">
              Be the first to share a workaround, a tool that helped, or a
              question that moves this forward.
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {comments.map((comment) => (
              <li key={comment.id}>
                <CommentItem
                  comment={comment}
                  onCommentUpdated={onCommentUpdated}
                  onReplyCreated={onCommentCreated}
                  onHelpfulChange={onHelpfulChange}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
