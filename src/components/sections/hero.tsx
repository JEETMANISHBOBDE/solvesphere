import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { HeroPreview } from "@/components/sections/hero-preview";
import { HeroSearch } from "@/components/sections/hero-search";
import { Container } from "@/components/shared/container";
import { Button } from "@/components/ui/button";

export function Hero() {
  return (
    <section className="intro">
      <Container className="intro-grid">
        <div className="intro-copy">
          <h1 className="intro-title animate-fade-up">Good problems.<span>Better answers.</span></h1>
          <p className="studio-lead animate-fade-up mt-5 max-w-[32rem] [animation-delay:75ms]">
            Find people tackling the same problems, discover tools worth trying, and see what still needs a solution.
          </p>
          <div className="animate-fade-up mt-7 flex flex-wrap items-center gap-3 [animation-delay:140ms]">
            <Button asChild size="lg"><Link href="/problems">Explore problems <ArrowUpRight aria-hidden="true" /></Link></Button>
            <Button asChild variant="secondary" size="lg"><Link href="/solutions">Find a tool</Link></Button>
          </div>
          <div className="animate-fade-up mt-6 [animation-delay:220ms]"><HeroSearch /></div>
        </div>
        <HeroPreview />
      </Container>
    </section>
  );
}

