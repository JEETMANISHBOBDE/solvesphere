import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Container } from "@/components/shared/container";

export function CommunitySection() {
  return (
    <section className="studio-cta relative">
      <Container className="studio-section flex flex-wrap items-end justify-between gap-6">
        <div>
          <h2 className="studio-section-heading">What should exist but doesn’t?</h2>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-[#37432c]">Share the problem you keep working around. Someone else might be stuck in the same place.</p>
        </div>
        <Link href="/submit" className="inline-flex min-h-12 items-center gap-3 rounded-lg bg-[#171b15] px-5 text-sm font-semibold text-[#eff2e7] hover:bg-[#2f3928]">
          Share a problem <ArrowUpRight size={18} aria-hidden="true" />
        </Link>
      </Container>
    </section>
  );
}

