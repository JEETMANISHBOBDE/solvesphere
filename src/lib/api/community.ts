import { apiRequest } from "./client";

import type { ProblemStatus } from "./problems";

export { getProblem, listProblems } from "./problems";
export type {
  DesiredSolution,
  ProblemCategory,
  ProblemFrequency,
  ProblemListResponse,
  ProblemSeverity,
  ProblemSort,
  ProblemStatus,
  ProblemSummary,
} from "./problems";

export interface CommunityComment {
  id: number;
  problem_id: number;
  parent_id: number | null;
  body: string;
  author_name: string | null;
  author_label: string;
  created_at: string;
  is_own: boolean;
  helpful_count: number;
  has_helped: boolean;
  replies: CommunityComment[];
}

export interface ProblemStats {
  problem_id: number;
  status: ProblemStatus;
  upvotes: number;
  comments: number;
  helpful_marks: number;
}

export interface CommunityStats {
  problems: number;
  solved: number;
  comments: number;
  upvotes: number;
}

export interface VoteResult {
  problem_id: number;
  upvoted: boolean;
  upvote_count: number;
}

export interface HelpfulResult {
  comment_id: number;
  helpful: boolean;
  helpful_count: number;
}

export function getProblemStats(
  problemId: number,
  signal?: AbortSignal,
): Promise<ProblemStats> {
  return apiRequest<ProblemStats>(`/api/problems/${problemId}/stats`, {
    signal,
  });
}

export function getComments(
  problemId: number,
  participantId?: string | null,
  signal?: AbortSignal,
): Promise<CommunityComment[]> {
  return apiRequest<CommunityComment[]>(
    `/api/problems/${problemId}/comments`,
    { participantId, signal },
  );
}

export function createComment(
  problemId: number,
  input: { body: string; parent_id?: number | null; author_name?: string | null },
  participantId: string,
): Promise<CommunityComment> {
  return apiRequest<CommunityComment>(`/api/problems/${problemId}/comments`, {
    method: "POST",
    body: input,
    participantId,
  });
}

export function setProblemVote(
  problemId: number,
  upvoted: boolean,
  participantId: string,
): Promise<VoteResult> {
  return apiRequest<VoteResult>(`/api/problems/${problemId}/vote`, {
    method: upvoted ? "POST" : "DELETE",
    participantId,
  });
}

export function setCommentHelpful(
  commentId: number,
  helpful: boolean,
  participantId: string,
): Promise<HelpfulResult> {
  return apiRequest<HelpfulResult>(`/api/comments/${commentId}/helpful`, {
    method: helpful ? "POST" : "DELETE",
    participantId,
  });
}

export function getCommunityStats(
  signal?: AbortSignal,
): Promise<CommunityStats> {
  return apiRequest<CommunityStats>("/api/community/stats", { signal });
}
