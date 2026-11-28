import type * as React from "react";

import { cn } from "@/lib/utils";

export function Container({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "mx-auto w-full max-w-[100rem] px-[clamp(1rem,4vw,4.25rem)]",
        className,
      )}
      {...props}
    />
  );
}
