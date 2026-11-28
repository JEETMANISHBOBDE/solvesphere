"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

import {
  getAccount, getLibrary, setBookmark, type Account, type Bookmark, type Library,
} from "@/lib/api/account";
import { ApiError } from "@/lib/api/client";

interface Session {
  account: Account | null;
  library: Library | null;
  loading: boolean;
  error: string | null;
}

interface AccountContextValue extends Session {
  refresh: () => void;
  setAccount: (account: Account | null) => void;
  changeBookmark: (entry: Bookmark, saved: boolean) => Promise<void>;
}

const emptySession: Session = { account: null, library: null, loading: false, error: null };
const AccountContext = createContext<AccountContextValue | null>(null);

export function AccountProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session>({ ...emptySession, loading: true });
  const [attempt, setAttempt] = useState(0);
  const generation = useRef(0);

  const loadLibrary = useCallback(async (account: Account, request: number, signal?: AbortSignal) => {
    try {
      const library = await getLibrary(signal);
      if (generation.current === request && !signal?.aborted) {
        setSession({ account, library, loading: false, error: null });
      }
    } catch (error) {
      if (generation.current !== request || signal?.aborted) return;
      setSession({
        account: error instanceof ApiError && error.status === 401 ? null : account,
        library: null, loading: false,
        error: error instanceof Error ? error.message : "Could not load your library.",
      });
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const request = ++generation.current;
    getAccount(controller.signal)
      .then((account) => {
        if (generation.current !== request || controller.signal.aborted) return;
        setSession({ ...emptySession, account, loading: true });
        return loadLibrary(account, request, controller.signal);
      })
      .catch((error: unknown) => {
        if (generation.current !== request || controller.signal.aborted) return;
        setSession({
          ...emptySession,
          error: error instanceof ApiError && error.status === 401
            ? null : error instanceof Error ? error.message : "Could not check your session.",
        });
      });
    return () => controller.abort();
  }, [attempt, loadLibrary]);

  function setAccount(account: Account | null) {
    const request = ++generation.current;
    setSession({ ...emptySession, account, loading: Boolean(account) });
    if (account) void loadLibrary(account, request);
  }

  async function changeBookmark(entry: Bookmark, saved: boolean) {
    const request = generation.current;
    try {
      await setBookmark(entry, saved);
    } catch (error) {
      if (generation.current === request && error instanceof ApiError && error.status === 401) {
        setAccount(null);
      }
      throw error;
    }
    if (generation.current !== request) return;
    setSession((current) => {
      if (!current.library) return current;
      if ("problem" in entry) {
        const remaining = current.library.problems.filter(({ id }) => id !== entry.problem.id);
        return { ...current, library: { ...current.library, problems: saved ? [entry.problem, ...remaining] : remaining } };
      }
      const remaining = current.library.tools.filter((slug) => slug !== entry.tool);
      return { ...current, library: { ...current.library, tools: saved ? [entry.tool, ...remaining] : remaining } };
    });
  }

  function refresh() {
    setSession((current) => ({ ...current, loading: true, error: null }));
    setAttempt((current) => current + 1);
  }

  return (
    <AccountContext.Provider value={{ ...session, refresh, setAccount, changeBookmark }}>
      {children}
    </AccountContext.Provider>
  );
}

export function useAccount() {
  const context = useContext(AccountContext);
  if (!context) throw new Error("useAccount must be used inside AccountProvider");
  return context;
}

