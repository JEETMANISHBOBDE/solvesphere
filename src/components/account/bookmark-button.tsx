"use client";

import Link from "next/link";
import { useState } from "react";
import { Bookmark as BookmarkIcon } from "lucide-react";

import { useAccount } from "@/components/account/account-provider";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { signInPath, type Bookmark } from "@/lib/api/account";
import { cn } from "@/lib/utils";

export function BookmarkButton({
  entry, label, returnTo, compact = false,
}: {
  entry: Bookmark;
  label: string;
  returnTo: string;
  compact?: boolean;
}) {
  const { account, library, loading, refresh, changeBookmark } = useAccount();
  const [pending, setPending] = useState(false);
  const { push } = useToast();
  const saved = Boolean(library && ("problem" in entry
    ? library.problems.some(({ id }) => entry.problem.id === id)
    : library.tools.includes(entry.tool)));
  const action = saved ? "Remove from library" : `Save ${label}`;
  const icon = <BookmarkIcon className={cn("size-4", saved && "fill-current text-primary")} aria-hidden="true" />;

  if (!account && !loading) {
    return (
      <Button asChild variant="secondary" size={compact ? "icon" : "default"}>
        <Link href={signInPath(returnTo)} aria-label={`Sign in to save ${label}`} title="Sign in to save">
          {icon}
          {!compact && `Save ${label}`}
        </Link>
      </Button>
    );
  }

  async function toggle() {
    if (!library) {
      refresh();
      return;
    }
    setPending(true);
    try {
      await changeBookmark(entry, !saved);
    } catch (error) {
      push({ title: "Couldn’t update your library", description: error instanceof Error ? error.message : undefined, variant: "error" });
    } finally {
      setPending(false);
    }
  }

  return (
    <Button
      type="button" variant="secondary" size={compact ? "icon" : "default"}
      aria-label={action} aria-pressed={saved} title={action} disabled={loading || pending} onClick={toggle}
    >
      {icon}
      {!compact && (saved ? "Saved to library" : `Save ${label}`)}
    </Button>
  );
}

