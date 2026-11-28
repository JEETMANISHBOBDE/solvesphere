import * as React from "react";

import { cn } from "@/lib/utils";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex min-h-28 w-full rounded-xl border border-border bg-white/[0.04] px-4 py-3 text-sm leading-relaxed text-foreground shadow-sm transition-colors outline-none",
        "placeholder:text-muted-foreground/80",
        "hover:border-white/20",
        "focus-visible:border-brand-indigo/60 focus-visible:ring-2 focus-visible:ring-brand-indigo/25",
        "disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
        "aria-invalid:border-rose-400/50 aria-invalid:focus-visible:border-rose-400/70 aria-invalid:focus-visible:ring-rose-400/20",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
