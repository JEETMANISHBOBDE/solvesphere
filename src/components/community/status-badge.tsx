import type { ProblemStatus } from "@/lib/api/community";
import { STATUS_META } from "@/lib/community";
import { cn } from "@/lib/utils";

export function StatusBadge({
  status,
  className,
}: {
  status: ProblemStatus;
  className?: string;
}) {
  const meta = STATUS_META[status] ?? STATUS_META.open;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-medium whitespace-nowrap",
        meta.className,
        className,
      )}
    >
      <span
        className={cn("size-1.5 rounded-full", meta.dot)}
        aria-hidden="true"
      />
      {meta.label}
    </span>
  );
}
