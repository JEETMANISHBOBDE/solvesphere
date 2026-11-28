"use client";

import { useId, useState } from "react";
import { Search } from "lucide-react";

import { SolutionCard } from "@/components/shared/solution-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { CATEGORY_OPTIONS } from "@/lib/community";
import { tools } from "@/lib/data/solutions";

const TOOLS_PER_PAGE = 12;

function searchText(value: string) {
  return value.normalize("NFKD").toLowerCase().replace(/\p{M}/gu, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

export function ToolDirectory({ initialCategory = "" }: { initialCategory?: string }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(initialCategory);
  const [limit, setLimit] = useState(TOOLS_PER_PAGE);
  const id = useId();
  const words = searchText(query).split(" ").filter(Boolean);
  const matches = tools.filter((tool) => {
    if (category && !tool.categories.includes(category)) return false;
    const text = searchText([tool.name, tool.category, tool.tagline, tool.best_for, ...tool.tags].join(" "));
    return words.every((word) => text.includes(word));
  });
  const visible = matches.slice(0, limit);

  function reset() {
    setQuery("");
    setCategory("");
    setLimit(TOOLS_PER_PAGE);
  }

  return (
    <section id="directory" className="mt-16 scroll-mt-24">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <h2 className="studio-section-heading">Tool directory</h2>
          <p className="mt-3 max-w-lg leading-relaxed text-muted-foreground">Browse software by the job you need it to do.</p>
        </div>
        <p className="studio-kicker text-muted-foreground" role="status">
          {visible.length < matches.length ? `${visible.length} of ` : ""}{matches.length} {matches.length === 1 ? "tool" : "tools"}
        </p>
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-[minmax(0,1fr)_15rem]">
        <div>
          <label htmlFor={`${id}-search`} className="studio-label">Search tools</label>
          <div className="relative">
            <Search size={17} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input id={`${id}-search`} type="search" value={query} onChange={(event) => {
              setQuery(event.target.value);
              setLimit(TOOLS_PER_PAGE);
            }} maxLength={120}
              placeholder="Try notes, invoices, or scheduling" className="pl-9 text-base sm:text-sm" />
          </div>
        </div>
        <div>
          <label htmlFor={`${id}-category`} className="studio-label">Problem category</label>
          <Select id={`${id}-category`} value={category} onChange={(event) => {
            setCategory(event.target.value);
            setLimit(TOOLS_PER_PAGE);
          }} className="text-base sm:text-sm">
            {CATEGORY_OPTIONS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
          </Select>
        </div>
      </div>
      {matches.length ? (
        <>
          <div id={`${id}-results`} className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {visible.map((tool) => <SolutionCard key={tool.slug} tool={tool} returnTo="/solutions#directory" />)}
          </div>
          {limit < matches.length && (
            <Button type="button" variant="secondary" className="mt-6" aria-controls={`${id}-results`}
              onClick={() => setLimit((value) => value + TOOLS_PER_PAGE)}>
              Show more tools
            </Button>
          )}
        </>
      ) : (
        <div className="studio-panel mt-6 p-8">
          <h3 className="font-display text-xl font-semibold">No tools match this search.</h3>
          <p className="mt-2 text-sm text-muted-foreground">Try another keyword or clear the category filter.</p>
          <Button variant="secondary" className="mt-4" onClick={reset}>Clear filters</Button>
        </div>
      )}
    </section>
  );
}

