import { cn } from "@/lib/utils";

function Shimmer({ className }: { className?: string }) {
  return (
    <span
      className={cn("block animate-pulse rounded-md bg-white/[0.06]", className)}
      aria-hidden="true"
    />
  );
}

export function ProblemCardSkeleton() {
  return (
    <div className="flex h-full flex-col gap-4 rounded-2xl border border-white/[0.06] bg-card/20 p-5 xl:p-6">
      <div className="flex items-center justify-between">
        <Shimmer className="h-3 w-24" />
        <Shimmer className="h-5 w-20 rounded-full" />
      </div>
      <div className="space-y-2.5">
        <Shimmer className="h-4 w-11/12" />
        <Shimmer className="h-4 w-2/3" />
      </div>
      <div className="space-y-2">
        <Shimmer className="h-3 w-full" />
        <Shimmer className="h-3 w-full" />
        <Shimmer className="h-3 w-4/5" />
      </div>
      <div className="mt-auto flex items-center justify-between border-t border-white/[0.05] pt-4">
        <Shimmer className="h-7 w-16 rounded-full" />
        <Shimmer className="h-3 w-20" />
      </div>
    </div>
  );
}

export function ProblemGridSkeleton({
  count = 6,
  className,
}: {
  count?: number;
  className?: string;
}) {
  return (
    <div
      className={cn("grid gap-4 sm:grid-cols-2 xl:grid-cols-3", className)}
      aria-label="Loading problems"
      aria-busy="true"
    >
      {Array.from({ length: count }).map((_, index) => (
        <ProblemCardSkeleton key={index} />
      ))}
    </div>
  );
}

export function ProblemDetailSkeleton() {
  return (
    <div className="animate-pulse space-y-6" aria-busy="true" aria-label="Loading problem">
      <Shimmer className="h-3 w-32" />
      <div className="rounded-3xl border border-white/[0.06] bg-card/20 p-6 sm:p-8">
        <div className="flex gap-2">
          <Shimmer className="h-5 w-24 rounded-full" />
          <Shimmer className="h-5 w-20 rounded-full" />
        </div>
        <Shimmer className="mt-5 h-8 w-4/5" />
        <Shimmer className="mt-2 h-8 w-3/5" />
        <div className="mt-5 space-y-2">
          <Shimmer className="h-3 w-full" />
          <Shimmer className="h-3 w-full" />
          <Shimmer className="h-3 w-3/4" />
        </div>
        <div className="mt-6 flex gap-3">
          <Shimmer className="h-9 w-28 rounded-full" />
          <Shimmer className="h-9 w-28 rounded-full" />
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <Shimmer className="h-64 w-full rounded-2xl" />
        <Shimmer className="h-48 w-full rounded-2xl" />
      </div>
    </div>
  );
}

export function CommentsSkeleton() {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading discussion">
      {Array.from({ length: 3 }).map((_, index) => (
        <div
          key={index}
          className="animate-pulse rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4"
        >
          <div className="flex items-center gap-2.5">
            <Shimmer className="size-8 rounded-full" />
            <div className="space-y-1.5">
              <Shimmer className="h-3 w-24" />
              <Shimmer className="h-2.5 w-16" />
            </div>
          </div>
          <div className="mt-3 space-y-2">
            <Shimmer className="h-3 w-full" />
            <Shimmer className="h-3 w-5/6" />
          </div>
        </div>
      ))}
    </div>
  );
}
