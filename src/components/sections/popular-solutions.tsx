import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Container } from "@/components/shared/container";
import { SolutionCard } from "@/components/shared/solution-card";
import { tools } from "@/lib/data/solutions";

export function PopularSolutionsSection() {
  return (
    <section id="solutions" className="studio-section">
      <Container>
        <div className="studio-reveal flex flex-wrap items-end justify-between gap-5">
          <div>
            <h2 className="studio-section-heading">Tools worth trying.</h2>
            <p className="studio-lead mt-4">A practical starting point for the work you’re trying to get done.</p>
          </div>
          <Link href="/solutions" className="studio-link text-primary">Open the tool directory <ArrowUpRight size={17} aria-hidden="true" /></Link>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {tools.slice(0, 3).map((tool) => <SolutionCard key={tool.slug} tool={tool} />)}
        </div>
      </Container>
    </section>
  );
}

