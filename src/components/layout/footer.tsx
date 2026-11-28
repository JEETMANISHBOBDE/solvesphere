import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Container } from "@/components/shared/container";
import { Logo } from "@/components/shared/logo";
import { footerNav, siteConfig } from "@/lib/site";

export function Footer() {
  return (
    <footer className="border-t border-border">
      <Container className="grid gap-10 py-14 sm:grid-cols-[1.6fr_1fr_1fr] lg:py-20">
        <div>
          <Logo />
          <p className="mt-5 max-w-[24ch] font-display text-2xl font-semibold leading-tight tracking-tight">{siteConfig.tagline}</p>
          <Link className="studio-link mt-5 text-primary" href="/submit">Share what’s in your way <ArrowUpRight size={16} aria-hidden="true" /></Link>
        </div>
        {footerNav.map(({ title, links }) => (
          <div key={title}>
            <h2 className="studio-kicker text-muted-foreground">{title}</h2>
            <ul className="mt-4 space-y-3 text-sm">
              {links.map(({ href, label }) => <li key={href}><Link className="hover:text-primary hover:underline" href={href}>{label}</Link></li>)}
            </ul>
          </div>
        ))}
      </Container>
    </footer>
  );
}

