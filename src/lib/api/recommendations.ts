import { apiRequest } from "./client";

export interface ToolRecommendation {
  slug: string;
  reason: string;
  watch_for: string;
}

export interface Recommendations {
  source: "openai";
  summary: string;
  tools: ToolRecommendation[];
}

export function getRecommendationStatus(signal?: AbortSignal) {
  return apiRequest<{ available: boolean }>("/api/recommendations/status", { signal });
}

export function requestRecommendations(description: string) {
  return apiRequest<Recommendations>("/api/recommendations", {
    method: "POST",
    body: { description },
    session: true,
  });
}

