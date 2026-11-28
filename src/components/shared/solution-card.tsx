import type { CSSProperties } from "react";
import { ArrowUpRight } from "lucide-react";

import { BookmarkButton } from "@/components/account/bookmark-button";
import type { ToolRecommendation } from "@/lib/api/recommendations";
import type { Tool } from "@/lib/data/solutions";

export function SolutionCard({
  tool, match, returnTo = "/solutions",
}: { tool: Tool; match?: ToolRecommendation; returnTo?: string }) {
  return (
    <article className="tool-card">
      <div className="flex items-start gap-3">
        <span aria-hidden="true" className="tool-tile" style={{ "--tool-accent": tool.accent } as CSSProperties}>{tool.initials}</span>
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-xl font-bold leading-tight">{tool.name}</h3>
          <p className="mt-1 text-xs text-muted-foreground">{tool.category}</p>
        </div>
        <BookmarkButton entry={{ tool: tool.slug }} label={tool.name} returnTo={returnTo} compact />
      </div>
      <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{tool.tagline}</p>
      <p className="mt-4 text-sm leading-relaxed"><strong className="text-primary">{match ? "Why it fits" : "Good for"}</strong> {match?.reason ?? tool.best_for}</p>
      {match && <p className="mt-3 text-sm leading-relaxed text-muted-foreground"><strong className="text-foreground">What to check</strong> {match.watch_for}</p>}
      <div className="mt-auto pt-5">
        <a href={tool.url} target="_blank" rel="noreferrer" className="studio-link">
          Visit {tool.name} <ArrowUpRight size={16} aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span>
        </a>
      </div>
    </article>
  );
}

