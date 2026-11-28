import type { Metadata } from "next";
import Link from "next/link";
import { Check, Eye, Lightbulb } from "lucide-react";

import { SubmitProblemForm } from "@/components/problems/submit-problem-form";
import { Container } from "@/components/shared/container";

export const metadata: Metadata = {
  title: "Share a problem",
  description: "Share a real-world problem. Describe what happens, who it affects, and what you’ve already tried.",
};

const tips = [
  "Describe the last time it happened and what got in your way.",
  "Mention constraints that affect the answer, such as time or budget.",
  "List what you tried so people can build on it.",
];

export default function SubmitProblemPage() {
  return (
    <Container className="studio-page">
      <header className="animate-fade-up">
        <h1 className="studio-title">Tell us what’s in the way.</h1>
        <p className="studio-lead mt-5">Describe the situation in your own words. It can help someone with the same problem find you here.</p>
      </header>
      <div className="mt-10 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] xl:gap-8">
        <SubmitProblemForm />
        <aside className="space-y-4 lg:sticky lg:top-24" aria-label="Submission guidance">
          <div className="studio-panel p-5">
            <Lightbulb className="mb-3 size-5 text-primary" aria-hidden="true" />
            <h2 className="font-display text-xl font-semibold">Make it concrete.</h2>
            <ul className="mt-4 space-y-4">
              {tips.map((tip) => (
                <li key={tip} className="flex gap-2.5 text-sm leading-relaxed text-muted-foreground">
                  <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />{tip}
                </li>
              ))}
            </ul>
          </div>
          <div className="studio-panel p-5">
            <Eye className="mb-3 size-5 text-primary" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold">This post is public.</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Leave out names, private contact details, and anything you don’t want other people to read.</p>
            <Link href="/privacy" className="studio-link mt-3 text-primary">How your information is used</Link>
          </div>
        </aside>
      </div>
    </Container>
  );
}

