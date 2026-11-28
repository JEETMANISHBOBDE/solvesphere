import type { Metadata } from "next";

import { Container } from "@/components/shared/container";
import { RecommendationPanel } from "@/components/solutions/recommendation-panel";
import { ToolDirectory } from "@/components/solutions/tool-directory";
import { CATEGORY_OPTIONS } from "@/lib/community";

export const metadata: Metadata = {
  title: "Tools",
  description: "Browse real tools or ask for a shortlist based on the problem you’re solving.",
};

export default async function SolutionsPage({
  searchParams,
}: { searchParams: Promise<{ from?: string; category?: string }> }) {
  const { from, category } = await searchParams;
  const parsed = from && /^\d+$/.test(from) ? Number(from) : 0;
  const problemId = parsed >= 1 && parsed <= 2_147_483_647 ? parsed : undefined;
  const categoryFilter = CATEGORY_OPTIONS.find(({ value }) => value === category)?.value ?? "";

  return (
    <Container className="studio-page">
      <header className="animate-fade-up">
        <h1 className="studio-title">Find a tool that fits.</h1>
        <p className="studio-lead mt-5">Look up software by what you’re trying to get done, or describe your problem for a shortlist you can compare.</p>
      </header>
      <RecommendationPanel key={problemId ?? "new"} from={problemId} />
      <ToolDirectory key={categoryFilter} initialCategory={categoryFilter} />
    </Container>
  );
}

