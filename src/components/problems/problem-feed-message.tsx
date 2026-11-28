import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

export function ProblemFeedMessage({
  icon: Icon,
  title,
  description,
  error = false,
  children,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  error?: boolean;
  children?: ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border px-5 py-10 text-center sm:py-14",
        error ? "border-rose-400/20 bg-rose-400/[0.05]" : "border-white/[0.08] bg-card/40",
      )}
    >
      <span
        className={cn(
          "mx-auto grid size-12 place-items-center rounded-2xl border",
          error ? "border-rose-400/25 bg-rose-400/10 text-rose-300" : "border-brand-indigo/20 bg-brand-indigo/10 text-brand-indigo",
        )}
      >
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <h3 className="mt-4 font-display text-xl font-semibold">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
        {description}
      </p>
      {children && <div className="mt-5 flex flex-wrap justify-center gap-3">{children}</div>}
    </div>
  );
}
