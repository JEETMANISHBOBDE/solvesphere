import * as React from "react";

import { cn } from "@/lib/utils";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "flex h-11 w-full min-w-0 rounded-xl border border-border bg-white/[0.04] px-4 py-2 text-sm text-foreground shadow-sm transition-colors outline-none",
        "placeholder:text-muted-foreground/80",
        "hover:border-white/20",
        "focus-visible:border-brand-indigo/60 focus-visible:ring-2 focus-visible:ring-brand-indigo/25",
        "aria-invalid:border-rose-400/50 aria-invalid:focus-visible:border-rose-400/70 aria-invalid:focus-visible:ring-rose-400/20",
        "disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
