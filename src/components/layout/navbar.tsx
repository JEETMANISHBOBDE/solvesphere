"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Bookmark, Menu, X } from "lucide-react";

import { useAccount } from "@/components/account/account-provider";
import { Container } from "@/components/shared/container";
import { Logo } from "@/components/shared/logo";
import { Button } from "@/components/ui/button";
import { mainNav } from "@/lib/site";

export function Navbar() {
  const path = usePathname();
  return <Navigation key={path} path={path} />;
}

function Navigation({ path }: { path: string }) {
  const [open, setOpen] = useState(false);
  const { account } = useAccount();

  useEffect(() => {
    if (!open) return;
    const dismiss = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", dismiss);
    return () => window.removeEventListener("keydown", dismiss);
  }, [open]);

  const active = (href: string) => path === href || path.startsWith(`${href}/`) ? "page" as const : undefined;
  const accountHref = account ? "/account" : "/sign-in";
  const accountLabel = account ? "My library" : "Sign in";

  return (
    <header className="site-nav sticky top-0 z-50 bg-background/92 backdrop-blur-[18px]">
      <Container className="flex h-16 items-center justify-between gap-4 lg:h-[4.65rem]">
        <Logo />
        <nav aria-label="Main" className="hidden sm:block">
          <ul className="flex items-center gap-2 xl:gap-5">
            {mainNav.map(({ label, href }) => (
              <li key={href}><Link className="site-nav-link" href={href} aria-current={active(href)}>{label}</Link></li>
            ))}
          </ul>
        </nav>
        <div className="hidden items-center gap-2 sm:flex">
          <Link href={accountHref} className="site-nav-link" aria-current={active(accountHref)}>
            {account && <Bookmark size={15} aria-hidden="true" />}{accountLabel}
          </Link>
          <Button asChild className="hidden md:inline-flex"><Link href="/submit">Share a problem <ArrowUpRight aria-hidden="true" /></Link></Button>
        </div>
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls={open ? "mobile-navigation" : undefined}
          aria-label={open ? "Close menu" : "Open menu"} className="grid size-11 place-items-center rounded-lg border border-border text-foreground sm:hidden">
          {open ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
        </button>
      </Container>
      {open && (
        <Container className="animate-fade-in border-t border-border pb-4 sm:hidden">
          <nav id="mobile-navigation" aria-label="Mobile" className="flex flex-col pt-2">
            {[...mainNav, { label: accountLabel, href: accountHref }].map(({ label, href }) => (
              <Link key={href} className="site-nav-link" href={href} aria-current={active(href)} onClick={() => setOpen(false)}>{label}</Link>
            ))}
            <Button asChild className="mt-3 justify-between"><Link href="/submit" onClick={() => setOpen(false)}>Share a problem <ArrowUpRight aria-hidden="true" /></Link></Button>
          </nav>
        </Container>
      )}
    </header>
  );
}

