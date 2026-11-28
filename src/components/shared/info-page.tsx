import type { ReactNode } from "react";
import { Container } from "@/components/shared/container";

export function InfoPage({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <Container className="studio-page">
      <header className="animate-fade-up">
        <h1 className="studio-title">{title}</h1>
        <p className="studio-lead mt-5">{description}</p>
      </header>
      <div className="mt-10 grid gap-5 md:grid-cols-2">{children}</div>
    </Container>
  );
}

export function InfoBlock({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="studio-panel p-6 sm:p-8">
      <h2 className="font-display text-xl font-bold">{title}</h2>
      <div className="mt-3 space-y-4 text-[.96rem] leading-relaxed text-muted-foreground">{children}</div>
    </section>
  );
}

