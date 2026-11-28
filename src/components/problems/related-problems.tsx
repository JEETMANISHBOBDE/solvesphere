"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { listProblems, type ProblemCategory, type ProblemRecord } from "@/lib/api/problems";
import { CATEGORY_META } from "@/lib/community";

export function RelatedProblems({ category, problemId }: { category: ProblemCategory; problemId: number }) {
  const [related, setRelated] = useState<ProblemRecord[]>([]);
  useEffect(() => {
    const controller = new AbortController();
    listProblems({ category, limit: 4 }, controller.signal).then(({ items }) => {
      if (!controller.signal.aborted) setRelated(items.filter(({ id }) => id !== problemId).slice(0, 3));
    }).catch(() => {});
    return () => controller.abort();
  }, [category, problemId]);

  return (
    <section className="studio-panel p-5">
      <h2 className="font-display text-lg font-semibold">More in {CATEGORY_META[category].label}</h2>
      {related.length > 0 && (
        <ul className="mt-3 divide-y divide-border">
          {related.map(({ id, title }) => (
            <li key={id}><Link href={`/problems/${id}`} className="flex items-center justify-between gap-2 py-2.5 text-sm leading-relaxed text-muted-foreground hover:text-primary">
              {title}<ArrowUpRight className="size-4 shrink-0" aria-hidden="true" />
            </Link></li>
          ))}
        </ul>
      )}
      <Link href={`/problems?category=${category}`} className="studio-link mt-3 text-primary">Browse category <ArrowUpRight size={16} aria-hidden="true" /></Link>
    </section>
  );
}

