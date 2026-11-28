import { apiRequest } from "./client";
import type { ProblemRecord } from "./problems";

export interface Account {
  email: string;
  display_name: string;
  email_verified: boolean;
}

export type AccountEmailMode = "verify" | "reset";

interface VerificationPending {
  email: string;
  verification_required: true;
}

export interface Library {
  problems: ProblemRecord[];
  tools: string[];
  submissions: ProblemRecord[];
}

export type Bookmark = { problem: ProblemRecord } | { tool: string };

interface Credentials {
  email: string;
  password: string;
}

export function authenticate(credentials: Credentials & { display_name?: string }) {
  const route = credentials.display_name === undefined ? "login" : "register";
  return apiRequest<Account | VerificationPending>(`/api/account/${route}`, {
    method: "POST", body: credentials, session: true,
  });
}

export function requestAccountEmail(email: string, mode: AccountEmailMode) {
  const route = mode === "verify" ? "verification-requests" : "password-reset-requests";
  return apiRequest<{ accepted: boolean }>(`/api/account/email/${route}`, {
    method: "POST", body: { email }, session: true,
  });
}

export function getAccountEmailStatus(signal?: AbortSignal) {
  return apiRequest<{ available: boolean; verification_required: boolean }>("/api/account/email/status", { signal });
}

export function completeAccountEmail(token: string, password: string, mode: AccountEmailMode) {
  const action = mode === "verify" ? "verify" : "reset-password";
  return apiRequest<void>(`/api/account/email/${action}`, {
    method: "POST", body: { token, password }, session: true,
  });
}

export function getAccount(signal?: AbortSignal) {
  return apiRequest<Account>("/api/account/me", { signal, session: true });
}

export function getLibrary(signal?: AbortSignal) {
  return apiRequest<Library>("/api/account/library", { signal, session: true });
}

export function signOut() {
  return apiRequest<void>("/api/account/logout", { method: "POST", session: true });
}

export function setBookmark(bookmark: Bookmark, saved: boolean) {
  const entry = "problem" in bookmark
    ? `problems/${bookmark.problem.id}`
    : `tools/${encodeURIComponent(bookmark.tool)}`;
  return apiRequest<void>(`/api/account/library/${entry}`, {
    method: saved ? "PUT" : "DELETE", session: true,
  });
}

export function updateSubmission(problemId: number, status: "open" | "solved") {
  return apiRequest<ProblemRecord>(`/api/account/submissions/${problemId}/status`, {
    method: "PATCH", body: { status }, session: true,
  });
}

export function signInPath(returnTo: string) {
  return `/sign-in?next=${encodeURIComponent(returnTo)}`;
}

export function safeReturnPath(value: string | string[] | undefined) {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) return "/account";
  const base = "https://solvesphere.local";
  try {
    const url = new URL(value, base);
    if (url.origin !== base || !/^\/(account|solutions|problems(?:\/\d+)?)$/.test(url.pathname)) return "/account";
    return url.pathname + url.search + url.hash;
  } catch {
    return "/account";
  }
}

