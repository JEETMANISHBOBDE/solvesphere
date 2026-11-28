"use client";

import { useState } from "react";
import { CornerDownRight, LoaderCircle, ThumbsUp } from "lucide-react";

import { CommentForm } from "@/components/community/comment-form";
import { useToast } from "@/components/ui/toast";
import {
  setCommentHelpful,
  type CommunityComment,
} from "@/lib/api/community";
import { formatProblemDate, formatRelativeTime, getInitials } from "@/lib/community";
import { getParticipantId } from "@/lib/participant";
import { cn, formatNumber } from "@/lib/utils";

const AVATAR_GRADIENTS = [
  "from-sky-400 to-blue-600",
  "from-violet-400 to-indigo-600",
  "from-emerald-400 to-teal-600",
  "from-amber-300 to-orange-500",
  "from-fuchsia-400 to-purple-600",
  "from-rose-400 to-red-500",
];

export type CommentPatch = Partial<
  Pick<CommunityComment, "helpful_count" | "has_helped">
>;

interface CommentItemProps {
  comment: CommunityComment;
  depth?: number;
  onCommentUpdated: (commentId: number, patch: CommentPatch) => void;
  onReplyCreated: () => void;
  onHelpfulChange?: (delta: number) => void;
}

export function CommentItem({
  comment,
  depth = 0,
  onCommentUpdated,
  onReplyCreated,
  onHelpfulChange,
}: CommentItemProps) {
  const toast = useToast();
  const [replying, setReplying] = useState(false);
  const [pending, setPending] = useState(false);
  const gradient = AVATAR_GRADIENTS[comment.id % AVATAR_GRADIENTS.length];

  async function toggleHelpful() {
    if (comment.is_own || pending) return;

    const participantId = getParticipantId();
    if (!participantId) return;

    const next = !comment.has_helped;
    const previous = {
      has_helped: comment.has_helped,
      helpful_count: comment.helpful_count,
    };

    setPending(true);
    onCommentUpdated(comment.id, {
      has_helped: next,
      helpful_count: Math.max(0, comment.helpful_count + (next ? 1 : -1)),
    });

    try {
      const result = await setCommentHelpful(comment.id, next, participantId);
      onCommentUpdated(comment.id, {
        has_helped: result.helpful,
        helpful_count: result.helpful_count,
      });
      onHelpfulChange?.(next ? 1 : -1);
      toast.push({
        variant: "success",
        title: next ? "Marked as helpful" : "Helpful mark removed",
      });
    } catch (caught) {
      onCommentUpdated(comment.id, previous);
      toast.push({
        variant: "error",
        title: "Could not update the contribution",
        description:
          caught instanceof Error ? caught.message : "Please try again.",
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <div
      className={cn(
        "rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 sm:p-5",
        depth > 0 && "bg-white/[0.015]",
      )}
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-full bg-linear-to-br text-[11px] font-semibold text-white ring-1 ring-white/10",
            gradient,
          )}
        >
          {getInitials(comment.author_label)}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-sm font-medium text-foreground">
              {comment.author_label}
            </span>
            {comment.is_own ? (
              <span className="rounded-full border border-brand-indigo/30 bg-brand-indigo/10 px-1.5 py-px text-[9px] font-medium tracking-wide text-indigo-200 uppercase">
                You
              </span>
            ) : null}
            <span className="text-[11px] text-muted-foreground">
              <span title={formatProblemDate(comment.created_at)}>
                {formatRelativeTime(comment.created_at)}
              </span>
            </span>
          </div>

          <p className="mt-2 text-sm leading-relaxed break-words whitespace-pre-line text-foreground/90">
            {comment.body}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={toggleHelpful}
              disabled={comment.is_own || pending}
              aria-pressed={comment.has_helped}
              title={
                comment.is_own
                  ? "You cannot mark your own contribution as helpful."
                  : comment.has_helped
                    ? "Remove your helpful mark"
                    : "Mark this contribution as helpful"
              }
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/60 disabled:cursor-not-allowed",
                comment.has_helped
                  ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200"
                  : "border-white/10 bg-white/[0.03] text-muted-foreground hover:border-white/20 hover:text-foreground",
                comment.is_own && "opacity-60",
              )}
            >
              {pending ? (
                <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <ThumbsUp
                  className={cn("size-3.5", comment.has_helped && "fill-current")}
                  aria-hidden="true"
                />
              )}
              {formatNumber(comment.helpful_count)}{" "}
              {comment.helpful_count === 1 ? "found this helpful" : "found this helpful"}
            </button>

            {depth === 0 ? (
              <button
                type="button"
                onClick={() => setReplying((current) => !current)}
                aria-expanded={replying}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:border-white/20 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none"
              >
                <CornerDownRight className="size-3.5" aria-hidden="true" />
                Reply
              </button>
            ) : null}
          </div>

          {replying ? (
            <CommentForm
              problemId={comment.problem_id}
              parentId={comment.id}
              compact
              onCreated={() => {
                setReplying(false);
                onReplyCreated();
              }}
              onCancel={() => setReplying(false)}
            />
          ) : null}
        </div>
      </div>

      {comment.replies.length > 0 ? (
        <div className="mt-4 space-y-3 border-l border-white/[0.07] pl-4 sm:ml-4">
          {comment.replies.map((reply) => (
            <CommentItem
              key={reply.id}
              comment={reply}
              depth={depth + 1}
              onCommentUpdated={onCommentUpdated}
              onReplyCreated={onReplyCreated}
              onHelpfulChange={onHelpfulChange}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
