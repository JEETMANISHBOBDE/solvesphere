import type { Metadata } from "next";
import { Suspense } from "react";

import { ProblemExplorer } from "@/components/community/problem-explorer";
import { ProblemGridSkeleton } from "@/components/community/skeletons";
import { Container } from "@/components/shared/container";

export const metadata: Metadata = {
  title: "Explore Problems",
  description: "Discover challenges people are facing and help find better solutions.",
};

export default function ProblemsPage() {
  return (
    <Suspense
      fallback={
        <Container className="py-[clamp(3rem,6vw,5rem)]">
          <ProblemGridSkeleton />
        </Container>
      }
    >
      <ProblemExplorer />
    </Suspense>
  );
}
