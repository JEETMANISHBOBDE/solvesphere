import Link from "next/link";
import { CalendarDays, Clock, Lock } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { StatusBadge } from "@/components/community/status-badge";
import type { ProblemRecord } from "@/lib/api/problems";
import {
  CATEGORY_META,
  FREQUENCY_LABELS,
  SEVERITY_META,
  formatProblemDate,
} from "@/lib/community";
import { cn } from "@/lib/utils";

export function ProblemCard({ problem }: { problem: ProblemRecord }) {
  const category = CATEGORY_META[problem.category];
  const severity = SEVERITY_META[problem.severity];

  return (
    <article className="h-full min-w-0">
      <Link
        href={`/problems/${problem.id}`}
        aria-label={`View Details for ${problem.title}`}
        className="tool-card group h-full gap-4 outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <span className="inline-flex items-center gap-2 text-xs font-medium tracking-wide text-muted-foreground">
            <span aria-hidden="true" className={cn("size-1.5 rounded-full", category.dot)} />
            {category.label}
          </span>
          <span className={cn("rounded-full border px-2.5 py-1 text-xs font-medium", severity.className)}>
            {severity.label}
          </span>
        </div>

        <div className="space-y-2">
          <h3 className="line-clamp-2 font-display text-lg leading-snug font-semibold break-words">
            {problem.title}
          </h3>
          <p className="line-clamp-3 text-sm leading-relaxed break-words text-muted-foreground">
            {problem.description}
          </p>
        </div>

        <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-muted-foreground">
          <time dateTime={problem.created_at} className="inline-flex items-center gap-1.5">
            <CalendarDays className="size-3.5" aria-hidden="true" />
            {formatProblemDate(problem.created_at)}
          </time>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="size-3.5" aria-hidden="true" />
            {FREQUENCY_LABELS[problem.frequency]}
          </span>
          {problem.status !== "open" && <StatusBadge status={problem.status} />}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-4">
          <span className={buttonVariants({ variant: "secondary", size: "sm" })}>
            View Details
          </span>
          {problem.is_anonymous && (
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <Lock className="size-3.5" aria-hidden="true" />
              Anonymous
            </span>
          )}
        </div>
      </Link>
    </article>
  );
}
