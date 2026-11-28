const STORAGE_KEY = "solvesphere.participant.id";

function createId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `guest-${Math.random().toString(36).slice(2, 12)}`;
}

/**
 * A stable anonymous participant identifier for guest votes and comments.
 * MVP only: this is stored in localStorage and is not a secure identity.
 */
export function getParticipantId(): string {
  if (typeof window === "undefined") return "";

  try {
    const existing = window.localStorage.getItem(STORAGE_KEY);
    if (existing) return existing;

    const id = createId();
    window.localStorage.setItem(STORAGE_KEY, id);
    return id;
  } catch {
    // Private mode / storage blocked: fall back to a per-page identity.
    return createId();
  }
}
