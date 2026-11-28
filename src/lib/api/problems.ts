import { API_BASE_URL, ApiError, apiRequest } from "./client";

export { API_BASE_URL, ApiError };

/** Keep in sync with backend/app/schemas/problem.py */
export const FIELD_LIMITS = {
  title: { min: 8, max: 120 },
  description: { min: 40, max: 5000 },
  targetAudience: { min: 3, max: 200 },
  attemptedSolutions: { max: 2000 },
  search: { max: 120 },
} as const;

export type ProblemCategory =
  | "technology"
  | "education"
  | "productivity"
  | "business"
  | "finance"
  | "lifestyle"
  | "healthcare"
  | "other";

export type ProblemFrequency =
  | "rarely"
  | "occasionally"
  | "frequently"
  | "daily"
  | "constant";

export type ProblemSeverity = "low" | "moderate" | "high" | "severe";

export type ProblemStatus =
  | "open"
  | "under_investigation"
  | "solution_proposed"
  | "solved";

export type ExploreProblemSort = "newest" | "oldest" | "severity";
export type ProblemSort = ExploreProblemSort | "popular" | "discussed";

export type DesiredSolution =
  | "existing_tool"
  | "professional_service"
  | "community_advice"
  | "new_product"
  | "not_sure";

export type ProblemField =
  | "title"
  | "description"
  | "category"
  | "targetAudience"
  | "frequency"
  | "severity"
  | "attemptedSolutions"
  | "desiredSolution";

export interface ProblemInput {
  title: string;
  description: string;
  category: ProblemCategory;
  target_audience: string;
  frequency: ProblemFrequency;
  severity: ProblemSeverity;
  attempted_solutions: string;
  desired_solution: DesiredSolution;
  is_anonymous: boolean;
}

export interface ProblemRecord extends ProblemInput {
  id: number;
  created_at: string;
  status: ProblemStatus;
}

export interface ProblemSummary extends ProblemRecord {
  upvote_count: number;
  comment_count: number;
  has_upvoted: boolean;
}

export interface ProblemListResponse {
  items: ProblemSummary[];
  total: number;
  total_submitted: number;
  page: number;
  skip: number;
  limit: number;
  total_pages: number;
}

interface ListProblemsParams {
  search?: string;
  q?: string;
  category?: ProblemCategory | "";
  severity?: ProblemSeverity | "";
  frequency?: ProblemFrequency | "";
  status?: ProblemStatus | "";
  solved?: boolean;
  sort?: ProblemSort;
  page?: number;
  skip?: number;
  limit?: number;
  participantId?: string | null;
}

export function listProblems(
  params: ListProblemsParams = {},
  signal?: AbortSignal,
): Promise<ProblemListResponse> {
  const query = new URLSearchParams();
  const search = params.search?.trim();
  const legacySearch = params.q?.trim();

  if (search) query.set("search", search);
  else if (legacySearch) query.set("q", legacySearch);
  if (params.category) query.set("category", params.category);
  if (params.severity) query.set("severity", params.severity);
  if (params.frequency) query.set("frequency", params.frequency);
  if (params.status) query.set("status", params.status);
  if (params.solved !== undefined) query.set("solved", String(params.solved));
  if (params.sort) query.set("sort", params.sort);
  if (params.page !== undefined) query.set("page", String(params.page));
  if (params.skip !== undefined) query.set("skip", String(params.skip));
  if (params.limit !== undefined) query.set("limit", String(params.limit));

  return apiRequest<ProblemListResponse>(`/api/problems?${query}`, {
    participantId: params.participantId,
    signal,
  });
}

export function getProblem(
  problemId: number,
  participantId?: string | null,
  signal?: AbortSignal,
): Promise<ProblemSummary> {
  return apiRequest<ProblemSummary>(`/api/problems/${problemId}`, {
    participantId,
    signal,
  });
}

const BACKEND_FIELD_MAP: Record<string, ProblemField> = {
  title: "title",
  description: "description",
  category: "category",
  target_audience: "targetAudience",
  frequency: "frequency",
  severity: "severity",
  attempted_solutions: "attemptedSolutions",
  desired_solution: "desiredSolution",
};

interface ValidationIssue {
  loc?: (string | number)[];
  msg?: string;
}

function readDetail(body: unknown): string | null {
  if (typeof body !== "object" || body === null) return null;
  const detail = (body as { detail?: unknown }).detail;
  return typeof detail === "string" ? detail : null;
}

function readValidationIssues(body: unknown): ValidationIssue[] | null {
  if (typeof body !== "object" || body === null) return null;
  const detail = (body as { detail?: unknown }).detail;
  if (!Array.isArray(detail)) return null;
  return detail.filter(
    (issue): issue is ValidationIssue =>
      typeof issue === "object" && issue !== null,
  );
}

function humanizeValidationMessage(message: string): string {
  if (message.includes("Field required")) return "This field is required.";
  if (message.includes("at least 8 characters")) return "Use at least 8 characters.";
  if (message.includes("at most 120 characters"))
    return "Keep the title under 120 characters.";
  if (message.includes("at least 40 characters"))
    return "Add at least 40 characters so the problem is clear.";
  if (message.includes("at most 5000 characters"))
    return "Keep the description under 5,000 characters.";
  if (message.includes("at most 200 characters"))
    return "Keep this under 200 characters.";
  if (message.includes("at most 2000 characters"))
    return "Keep this under 2,000 characters.";
  if (message.includes("Input should be"))
    return "Choose one of the available options.";
  return "Please check this value.";
}

/**
 * Submit a problem to the FastAPI backend.
 *
 * Throws {@link ApiError} with `fieldErrors` when the API returns 422,
 * and a friendly message for network or server failures.
 */
export async function submitProblem(
  input: ProblemInput,
): Promise<ProblemRecord> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}/api/problems`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(input),
      cache: "no-store",
      credentials: "include",
    });
  } catch {
    throw new ApiError(
      "We couldn’t reach the SolveSphere API. Check your connection and try again.",
    );
  }

  const body: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === 422) {
      const issues = readValidationIssues(body);
      if (issues) {
        const fieldErrors: Record<string, string> = {};

        for (const issue of issues) {
          const backendField = issue.loc?.[issue.loc.length - 1];
          if (typeof backendField !== "string") continue;

          const field = BACKEND_FIELD_MAP[backendField];
          if (field) {
            fieldErrors[field] = humanizeValidationMessage(issue.msg ?? "");
          }
        }

        throw new ApiError(
          "Some fields need attention. Review the highlights and try again.",
          { status: 422, fieldErrors },
        );
      }
    }

    throw new ApiError(
      readDetail(body) ?? "We couldn’t submit your problem. Please try again.",
      { status: response.status },
    );
  }

  if (
    typeof body !== "object" ||
    body === null ||
    typeof (body as ProblemRecord).id !== "number"
  ) {
    throw new ApiError(
      "The server returned an unexpected response. Please try again.",
      { status: response.status },
    );
  }

  return body as ProblemRecord;
}
