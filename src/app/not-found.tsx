import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { Container } from "@/components/shared/container";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <section className="relative isolate flex flex-1 items-center overflow-hidden py-[clamp(4rem,8vw,8rem)]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_55%_at_50%_0%,rgba(79,124,255,0.18),transparent_70%)]" />
        <div className="bg-grid mask-fade-edges absolute inset-0 opacity-30" />
      </div>

      <Container>
        <div className="mx-auto flex max-w-xl flex-col items-center text-center">
          <span className="text-gradient-brand font-display text-7xl leading-none font-semibold tracking-tight sm:text-8xl">
            404
          </span>
          <h1 className="mt-5 font-display text-2xl font-semibold tracking-tight sm:text-3xl">
            This page is not part of the sphere
          </h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
            The link may be outdated, or this page has not been built yet. The
            problems are still waiting for you.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link href="/">
                <ArrowLeft className="size-4" aria-hidden="true" />
                Back to home
              </Link>
            </Button>
            <Button asChild variant="secondary" size="lg">
              <Link href="/problems">Explore problems</Link>
            </Button>
          </div>
        </div>
      </Container>
    </section>
  );
}
