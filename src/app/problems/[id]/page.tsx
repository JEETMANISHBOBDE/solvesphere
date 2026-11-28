import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ProblemDetail } from "@/components/community/problem-detail";

export const metadata: Metadata = {
  title: "Problem",
  description:
    "Read the full problem, who it affects, and what solutions have already been tried.",
};

export default async function ProblemDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const problemId = Number(id);

  if (!/^\d+$/.test(id) || problemId < 1 || problemId > 2_147_483_647) {
    notFound();
  }

  return <ProblemDetail key={problemId} problemId={problemId} />;
}
