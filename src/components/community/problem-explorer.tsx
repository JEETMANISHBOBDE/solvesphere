"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ClipboardList, Info, Plus, SearchX } from "lucide-react";

import { Pagination } from "@/components/community/pagination";
import { ProblemFilters, type ProblemFilterState } from "@/components/community/problem-filters";
import { ProblemGridSkeleton } from "@/components/community/skeletons";
import { ProblemFeedMessage } from "@/components/problems/problem-feed-message";
import { Container } from "@/components/shared/container";
import { ProblemCard } from "@/components/shared/problem-card";
import { Button } from "@/components/ui/button";
import { FIELD_LIMITS, listProblems, type ProblemListResponse } from "@/lib/api/problems";
import { CATEGORY_OPTIONS, PAGE_SIZE, SORT_OPTIONS } from "@/lib/community";
import { formatNumber } from "@/lib/utils";

const DEFAULT_FILTERS: ProblemFilterState = { q: "", category: "", sort: "newest", status: "" };

function readFilters(params: Pick<URLSearchParams, "get">): ProblemFilterState {
  const status = params.get("status");
  return {
    q: (params.get("q") ?? "").slice(0, FIELD_LIMITS.search.max),
    category: CATEGORY_OPTIONS.find(({ value }) => value === params.get("category"))?.value ?? "",
    sort: SORT_OPTIONS.find(({ value }) => value === params.get("sort"))?.value ?? "newest",
    status: status === "solved" || status === "unsolved" ? status : "",
  };
}

function readPage(value: string | null): number {
  if (!value || !/^\d+$/.test(value)) return 1;

  const page = Number(value);
  return page >= 1 && page <= 2_147_483_647 ? page : 1;
}

function writeUrl(filters: ProblemFilterState, page: number, push = false) {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.category) params.set("category", filters.category);
  if (filters.status) params.set("status", filters.status);
  if (filters.sort !== "newest") params.set("sort", filters.sort);
  if (page > 1) params.set("page", String(page));

  const path = window.location.pathname + (params.size ? `?${params}` : "");
  if (push) window.history.pushState(null, "", path);
  else window.history.replaceState(null, "", path);
}

type RequestResult =
  | { key: string; data: ProblemListResponse }
  | { key: string; error: string };

export function ProblemExplorer() {
  const params = useSearchParams();
  const filters = readFilters(params);
  const { category, sort, status } = filters;
  const search = filters.q.trim();
  const page = readPage(params.get("page"));

  const [result, setResult] = useState<RequestResult | null>(null);
  const [attempt, setAttempt] = useState(0);
  const resultsRef = useRef<HTMLElement>(null);
  const key = JSON.stringify([search, category, sort, status, page, attempt]);
  const current = result?.key === key ? result : null;
  const data = current && "data" in current ? current.data : null;
  const error = current && "error" in current ? current.error : null;
  const totalSubmitted = result && "data" in result ? result.data.total_submitted : null;
  const hasItems = Boolean(data?.items.length);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      listProblems({
        search, category, sort, page, limit: PAGE_SIZE,
        solved: status ? status === "solved" : undefined,
      }, controller.signal)
        .then((data) => {
          if (controller.signal.aborted) return;

          const lastPage = Math.max(1, data.total_pages);
          if (data.page > lastPage) {
            const url = new URLSearchParams(window.location.search);
            const latest = readFilters(url);
            if (
              readPage(url.get("page")) === page &&
              latest.q.trim() === search &&
              latest.category === category &&
              latest.status === status &&
              latest.sort === sort
            ) {
              writeUrl(latest, lastPage);
            }
            return;
          }
          setResult({ key, data });
        })
        .catch((caught: unknown) => {
          if (controller.signal.aborted) return;
          setResult({
            key,
            error: caught instanceof Error ? caught.message : "Try loading the problems again.",
          });
        });
    }, search ? 250 : 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [search, category, sort, status, page, key]);

  function resetFilters() {
    writeUrl(DEFAULT_FILTERS, 1);
  }

  function updateFilters(patch: Partial<ProblemFilterState>) {
    const current = readFilters(new URLSearchParams(window.location.search));
    writeUrl({ ...current, ...patch }, 1);
  }

  function changePage(next: number) {
    writeUrl(filters, next, true);
    resultsRef.current?.focus({ preventScroll: true });
    resultsRef.current?.scrollIntoView({ block: "start" });
  }

  return (
    <section className="relative isolate overflow-hidden">
      <Container className="studio-page">
        <header className="animate-fade-up flex flex-wrap items-end justify-between gap-5">
          <div>
            <h1 className="studio-title max-w-none">Explore problems.</h1>
            <p className="studio-lead mt-4">
              Discover challenges people are facing and help find better solutions.
            </p>
            <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
              <ClipboardList className="size-4 text-brand-indigo" aria-hidden="true" />
              {totalSubmitted === null ? (
                error ? "Submission count unavailable" : "Loading submission count…"
              ) : (
                <span>
                  <strong className="font-semibold text-foreground">{formatNumber(totalSubmitted)}</strong>{" "}
                  {totalSubmitted === 1 ? "problem submitted" : "problems submitted"}
                </span>
              )}
            </p>
          </div>
          <Button asChild>
            <Link href="/submit">
              <Plus className="size-4" aria-hidden="true" />
              Submit a problem
            </Link>
          </Button>
        </header>

        <div className="mt-8">
          <ProblemFilters
            value={filters}
            onChange={updateFilters}
            onReset={resetFilters}
          />
        </div>

        <section
          ref={resultsRef}
          tabIndex={-1}
          aria-labelledby="problem-results"
          className="mt-7 scroll-mt-24 outline-none"
        >
          <h2 id="problem-results" className="sr-only">Problem results</h2>
          <p
            role="status"
            className={!current || hasItems ? "mb-4 text-sm text-muted-foreground" : "sr-only"}
          >
            {!current && "Loading problems…"}
            {error && "The problem list could not be loaded."}
            {data?.total_submitted === 0 && "No problems have been submitted yet."}
            {data && data.total_submitted > 0 && data.total === 0 && "No matching problems."}
            {data && hasItems &&
              `Showing ${formatNumber(data.skip + 1)}–${formatNumber(data.skip + data.items.length)} of ${formatNumber(data.total)} ${data.total === 1 ? "problem" : "problems"}`}
          </p>

          {!current && <ProblemGridSkeleton />}
          {error && (
            <ProblemFeedMessage icon={Info} title="We couldn’t load the problems" description={error} error>
              <Button type="button" variant="secondary" onClick={() => setAttempt((value) => value + 1)}>
                Try again
              </Button>
            </ProblemFeedMessage>
          )}
          {data && data.total_submitted === 0 && (
            <ProblemFeedMessage
              icon={ClipboardList}
              title="No problems have been submitted yet"
              description="What’s a challenge you keep running into? Be the first to share it."
            >
              <Button asChild>
                <Link href="/submit">Share the first problem</Link>
              </Button>
            </ProblemFeedMessage>
          )}
          {data && data.total_submitted > 0 && data.total === 0 && (
            <ProblemFeedMessage
              icon={SearchX}
              title="No matching problems"
              description="Try another keyword, choose a different category, or reset your filters."
            >
              <Button type="button" variant="secondary" onClick={resetFilters}>Reset filters</Button>
            </ProblemFeedMessage>
          )}
          {data && hasItems && (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {data.items.map((problem) => <ProblemCard key={problem.id} problem={problem} />)}
              </div>
              <Pagination page={data.page} pageCount={data.total_pages} onPageChange={changePage} />
            </>
          )}
        </section>
      </Container>
    </section>
  );
}
