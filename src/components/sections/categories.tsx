import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Container } from "@/components/shared/container";
import { categories } from "@/lib/data/categories";

export function CategoriesSection() {
  return (
    <section id="categories" className="paper-section studio-section">
      <Container>
        <div className="studio-reveal flex flex-wrap items-end justify-between gap-5">
          <h2 className="studio-section-heading">Where’s the friction?</h2>
          <Link href="/problems" className="studio-link">Browse every problem <ArrowUpRight size={17} aria-hidden="true" /></Link>
        </div>
        <div className="mt-9 grid overflow-hidden rounded-lg border border-(--paper-line) bg-(--paper-line) gap-px sm:grid-cols-2 lg:grid-cols-4">
          {categories.map(({ name, slug, description, icon: Icon }) => (
            <Link key={slug} className="paper-category" href={`/problems?category=${slug}`}>
              <span className="flex items-center justify-between gap-3"><Icon size={23} strokeWidth={1.7} aria-hidden="true" /><ArrowUpRight size={17} strokeWidth={1.7} aria-hidden="true" /></span>
              <span><span className="block font-display text-xl font-bold tracking-tight">{name}</span><span className="mt-2 block text-sm leading-relaxed text-[#454c40]">{description}</span></span>
            </Link>
          ))}
        </div>
      </Container>
    </section>
  );
}

