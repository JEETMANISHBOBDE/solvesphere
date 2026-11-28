import type {
  DesiredSolution,
  ExploreProblemSort,
  ProblemCategory,
  ProblemFrequency,
  ProblemSeverity,
  ProblemStatus,
} from "@/lib/api/problems";

export const PAGE_SIZE = 12;

export const STATUS_META: Record<
  ProblemStatus,
  { label: string; className: string; dot: string }
> = {
  open: {
    label: "Open",
    className: "border-sky-400/25 bg-sky-400/10 text-sky-200",
    dot: "bg-sky-400",
  },
  under_investigation: {
    label: "Under investigation",
    className: "border-amber-400/25 bg-amber-400/10 text-amber-200",
    dot: "bg-amber-400",
  },
  solution_proposed: {
    label: "Solution proposed",
    className: "border-violet-400/25 bg-violet-400/10 text-violet-200",
    dot: "bg-violet-400",
  },
  solved: {
    label: "Solved",
    className: "border-emerald-400/25 bg-emerald-400/10 text-emerald-200",
    dot: "bg-emerald-400",
  },
};

export const SEVERITY_META: Record<
  ProblemSeverity,
  { label: string; className: string; dot: string }
> = {
  low: {
    label: "Low impact",
    className: "border-white/10 bg-white/[0.04] text-muted-foreground",
    dot: "bg-slate-400",
  },
  moderate: {
    label: "Moderate",
    className: "border-sky-400/20 bg-sky-400/10 text-sky-200",
    dot: "bg-sky-400",
  },
  high: {
    label: "High impact",
    className: "border-amber-400/20 bg-amber-400/10 text-amber-200",
    dot: "bg-amber-400",
  },
  severe: {
    label: "Severe",
    className: "border-rose-400/20 bg-rose-400/10 text-rose-200",
    dot: "bg-rose-400",
  },
};

export const CATEGORY_META: Record<
  ProblemCategory,
  { label: string; dot: string }
> = {
  technology: { label: "Technology", dot: "bg-sky-400" },
  education: { label: "Education", dot: "bg-violet-400" },
  productivity: { label: "Productivity", dot: "bg-amber-300" },
  business: { label: "Business", dot: "bg-emerald-400" },
  finance: { label: "Finance", dot: "bg-teal-300" },
  lifestyle: { label: "Lifestyle", dot: "bg-fuchsia-400" },
  healthcare: { label: "Healthcare", dot: "bg-rose-400" },
  other: { label: "Other", dot: "bg-slate-300" },
};

export const FREQUENCY_LABELS: Record<ProblemFrequency, string> = {
  rarely: "Rarely",
  occasionally: "Occasionally",
  frequently: "Frequently",
  daily: "Daily",
  constant: "Constantly",
};

export const DESIRED_SOLUTION_LABELS: Record<DesiredSolution, string> = {
  existing_tool: "An existing tool",
  professional_service: "A professional service",
  community_advice: "Community advice",
  new_product: "A new product",
  not_sure: "Not sure yet",
};

export const SORT_OPTIONS: { value: ExploreProblemSort; label: string }[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "severity", label: "Highest impact first" },
];

export const STATUS_OPTIONS: { value: ProblemStatus | ""; label: string }[] = [
  { value: "", label: "Any status" },
  { value: "open", label: "Open" },
  { value: "under_investigation", label: "Under investigation" },
  { value: "solution_proposed", label: "Solution proposed" },
  { value: "solved", label: "Solved" },
];

export const CATEGORY_OPTIONS: { value: ProblemCategory | ""; label: string }[] =
  [
    { value: "", label: "All categories" },
    ...(
      Object.entries(CATEGORY_META) as [
        ProblemCategory,
        { label: string; dot: string },
      ][]
    ).map(([value, meta]) => ({ value, label: meta.label })),
  ];

export const SEVERITY_OPTIONS: { value: ProblemSeverity | ""; label: string }[] =
  [
    { value: "", label: "Any impact" },
    { value: "low", label: "Low" },
    { value: "moderate", label: "Moderate" },
    { value: "high", label: "High" },
    { value: "severe", label: "Severe" },
  ];

export const FREQUENCY_OPTIONS: {
  value: ProblemFrequency | "";
  label: string;
}[] = [
  { value: "", label: "Any frequency" },
  { value: "rarely", label: "Rarely" },
  { value: "occasionally", label: "Occasionally" },
  { value: "frequently", label: "Frequently" },
  { value: "daily", label: "Daily" },
  { value: "constant", label: "Constantly" },
];

export function formatProblemDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown date";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function formatRelativeTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "recently";

  const diffMs = Date.now() - date.getTime();
  const minutes = Math.round(diffMs / 60_000);
  const formatter = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

  if (minutes < 1) return "just now";
  if (minutes < 60) return formatter.format(-minutes, "minute");

  const hours = Math.round(minutes / 60);
  if (hours < 24) return formatter.format(-hours, "hour");

  const days = Math.round(hours / 24);
  if (days < 30) return formatter.format(-days, "day");

  const months = Math.round(days / 30);
  if (months < 12) return formatter.format(-months, "month");

  return formatter.format(-Math.round(months / 12), "year");
}

export function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}
