import * as React from "react";
import { ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";

function Select({
  className,
  children,
  ...props
}: React.ComponentProps<"select">) {
  return (
    <div className="relative">
      <select
        data-slot="select"
        className={cn(
          "h-11 w-full appearance-none rounded-xl border border-border bg-white/[0.04] px-4 pr-10 text-sm text-foreground shadow-sm transition-colors outline-none",
          "hover:border-white/20",
          "focus-visible:border-brand-indigo/60 focus-visible:ring-2 focus-visible:ring-brand-indigo/25",
          "disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
          "aria-invalid:border-rose-400/50 aria-invalid:focus-visible:border-rose-400/70 aria-invalid:focus-visible:ring-rose-400/20",
          "[&>option]:bg-[#0a1226] [&>option]:text-foreground",
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
    </div>
  );
}

export { Select };
