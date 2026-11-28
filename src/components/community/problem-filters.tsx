import { useEffect, useRef } from "react";
import { Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { FIELD_LIMITS, type ExploreProblemSort, type ProblemCategory } from "@/lib/api/problems";
import { CATEGORY_OPTIONS, SORT_OPTIONS } from "@/lib/community";

export interface ProblemFilterState {
  q: string;
  category: ProblemCategory | "";
  sort: ExploreProblemSort;
  status: "" | "unsolved" | "solved";
}

export function ProblemFilters({
  value,
  onChange,
  onReset,
}: {
  value: ProblemFilterState;
  onChange: (patch: Partial<ProblemFilterState>) => void;
  onReset: () => void;
}) {
  const searchInput = useRef<HTMLInputElement>(null);
  const active = Boolean(value.q || value.category || value.status || value.sort !== "newest");

  useEffect(() => {
    const input = searchInput.current;
    const urlQuery = new URLSearchParams(window.location.search).get("q") ?? "";

    // URL updates can render after the next keystroke. Sync only to the latest URL.
    if (input && value.q === urlQuery.slice(0, FIELD_LIMITS.search.max) && input.value !== value.q) {
      input.value = value.q;
    }
  }, [value.q]);

  return (
    <div className="studio-panel p-4 sm:p-5">
      <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-[minmax(0,1fr)_minmax(9rem,0.4fr)_minmax(9rem,0.4fr)_minmax(10rem,0.4fr)]">
        <div className="min-w-0 sm:col-span-3 lg:col-span-1" role="search">
          <label htmlFor="explore-search" className="mb-2 block text-sm font-medium">
            Search problems
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              ref={searchInput}
              id="explore-search"
              type="search"
              defaultValue={value.q}
              maxLength={FIELD_LIMITS.search.max}
              onChange={(event) => onChange({ q: event.target.value })}
              placeholder="Search by title or keyword"
              className="h-11 pl-10 text-base sm:text-sm"
            />
          </div>
        </div>
        <div className="min-w-0">
          <label htmlFor="explore-category" className="mb-2 block text-sm font-medium">
            Category
          </label>
          <Select
            id="explore-category"
            className="text-base sm:text-sm"
            value={value.category}
            onChange={(event) => onChange({ category: event.target.value as ProblemFilterState["category"] })}
          >
            {CATEGORY_OPTIONS.map(({ value, label }) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </Select>
        </div>
        <div className="min-w-0">
          <label htmlFor="explore-status" className="mb-2 block text-sm font-medium">Status</label>
          <Select id="explore-status" value={value.status} className="text-base sm:text-sm"
            onChange={(event) => onChange({ status: event.target.value as ProblemFilterState["status"] })}>
            <option value="">Any status</option>
            <option value="unsolved">Unsolved</option>
            <option value="solved">Marked solved</option>
          </Select>
        </div>
        <div className="min-w-0">
          <label htmlFor="explore-sort" className="mb-2 block text-sm font-medium">
            Sort by
          </label>
          <Select
            id="explore-sort"
            className="text-base sm:text-sm"
            value={value.sort}
            onChange={(event) => onChange({ sort: event.target.value as ExploreProblemSort })}
          >
            {SORT_OPTIONS.map(({ value, label }) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </Select>
        </div>
      </div>
      {active && (
        <Button type="button" variant="ghost" size="sm" onClick={onReset} className="mt-2 -ml-2">
          Reset filters
        </Button>
      )}
    </div>
  );
}
