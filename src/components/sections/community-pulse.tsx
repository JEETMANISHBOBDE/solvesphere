"use client";

import { useEffect, useState } from "react";
import { getCommunityStats, type CommunityStats } from "@/lib/api/community";
import { Container } from "@/components/shared/container";
import { formatNumber } from "@/lib/utils";

const measures = [
  ["problems", "Problems shared"],
  ["comments", "Replies"],
  ["solved", "Marked solved"],
] as const;

export function CommunityPulse() {
  const [activity, setActivity] = useState<CommunityStats | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    getCommunityStats(controller.signal).then(setActivity).catch(() => {});
    return () => controller.abort();
  }, []);

  return (
    <section aria-label="SolveSphere activity" className="signal-rail">
      <Container className="grid items-stretch sm:grid-cols-[9rem_1fr] md:grid-cols-[14rem_1fr]">
        <p className="studio-kicker flex items-center gap-2 self-center pt-4 text-primary sm:pt-0"><span className="size-1.5 rounded-full bg-primary" />Community activity</p>
        <dl className="grid grid-cols-3">
          {measures.map(([key, label]) => (
            <div key={key} className="signal-cell">
              <dt>{label}</dt>
              <dd>{activity ? formatNumber(activity[key]) : "—"}</dd>
            </div>
          ))}
        </dl>
      </Container>
    </section>
  );
}

