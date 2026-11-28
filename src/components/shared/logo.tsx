import Link from "next/link";
import { Orbit } from "lucide-react";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return <span className={cn("site-mark", className)}><Orbit size={23} strokeWidth={1.85} aria-hidden="true" /></span>;
}

export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" aria-label="SolveSphere home"
      className={cn("group inline-flex shrink-0 items-center gap-2.5 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring", className)}>
      <LogoMark className="motion-safe:transition-transform motion-safe:group-hover:-rotate-6" />
      <span className="font-display text-[1.22rem] font-bold tracking-[-0.063em]">SolveSphere<span className="ml-0.5 text-primary">.</span></span>
    </Link>
  );
}

