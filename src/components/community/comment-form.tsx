"use client";

import { useState, type FormEvent } from "react";
import { LoaderCircle, Send } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { createComment, type CommunityComment } from "@/lib/api/community";
import { getParticipantId } from "@/lib/participant";
import { cn } from "@/lib/utils";

const BODY_MIN = 2;
const BODY_MAX = 2_000;
const NAME_MAX = 60;

interface CommentFormProps {
  problemId: number;
  parentId?: number | null;
  compact?: boolean;
  onCreated: (comment: CommunityComment) => void;
  onCancel?: () => void;
}

export function CommentForm({
  problemId,
  parentId = null,
  compact = false,
  onCreated,
  onCancel,
}: CommentFormProps) {
  const toast = useToast();
  const [body, setBody] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const inputId = parentId ? `reply-${parentId}` : "comment";
  const nearLimit = body.length > BODY_MAX * 0.9;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmed = body.trim();
    if (trimmed.length < BODY_MIN) {
      setError("Write at least 2 characters.");
      return;
    }
    if (trimmed.length > BODY_MAX) {
      setError(`Keep the contribution under ${BODY_MAX.toLocaleString("en-US")} characters.`);
      return;
    }

    const participantId = getParticipantId();
    if (!participantId) {
      setError("This browser could not create a participant id.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const comment = await createComment(
        problemId,
        {
          body: trimmed,
          parent_id: parentId ?? undefined,
          author_name: name.trim() || null,
        },
        participantId,
      );

      toast.push({
        variant: "success",
        title: parentId ? "Reply posted" : "Contribution posted",
        description: "Thanks for helping the next person who finds this problem.",
      });

      setBody("");
      setName("");
      onCreated(comment);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "We couldn’t post your contribution. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={cn(
        "rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4",
        compact ? "mt-1" : "sm:p-5",
      )}
    >
      <label htmlFor={`${inputId}-body`} className="sr-only">
        {parentId ? "Write a reply" : "Share a contribution"}
      </label>
      <Textarea
        id={`${inputId}-body`}
        value={body}
        onChange={(event) => setBody(event.target.value)}
        onFocus={() => setError(null)}
        maxLength={BODY_MAX}
        rows={compact ? 3 : 4}
        placeholder={
          parentId
            ? "Write a reply — what worked, or what should they try next?"
            : "Share what you know. What worked, what failed, or what would you build?"
        }
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${inputId}-error` : undefined}
        className={cn(compact && "min-h-20")}
      />

      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-1 items-center gap-3">
          <label htmlFor={`${inputId}-name`} className="sr-only">
            Display name (optional)
          </label>
          <Input
            id={`${inputId}-name`}
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={NAME_MAX}
            placeholder="Display name (optional)"
            autoComplete="nickname"
            className="h-10 max-w-[16rem] text-[13px]"
          />
          <span
            className={cn(
              "ml-auto hidden text-[11px] tabular-nums sm:block",
              nearLimit ? "text-amber-300" : "text-muted-foreground/70",
            )}
          >
            {body.length.toLocaleString("en-US")}/
            {BODY_MAX.toLocaleString("en-US")}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {onCancel ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onCancel}
              disabled={submitting}
            >
              Cancel
            </Button>
          ) : null}
          <Button
            type="submit"
            size={compact ? "sm" : "default"}
            disabled={submitting}
            className="gap-1.5"
          >
            {submitting ? (
              <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="size-3.5" aria-hidden="true" />
            )}
            {parentId ? "Post reply" : "Post contribution"}
          </Button>
        </div>
      </div>

      {error ? (
        <p id={`${inputId}-error`} role="alert" className="mt-2 text-xs text-rose-300">
          {error}
        </p>
      ) : (
        <p className="mt-2 text-[11px] text-muted-foreground/70">
        Replies use your optional display name and a browser identifier. Your account details stay private.
        </p>
      )}
    </form>
  );
}
