"use client";

import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import type { FormEvent } from "react";

export function HeroSearch() {
  const router = useRouter();

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = String(new FormData(event.currentTarget).get("q") ?? "").trim();
    router.push(query ? `/problems?q=${encodeURIComponent(query)}` : "/problems");
  }

  return (
    <form onSubmit={search} className="intro-search" role="search">
      <label htmlFor="home-problem-search" className="sr-only">Search real problems</label>
      <input id="home-problem-search" name="q" placeholder="Search real problems" maxLength={120} autoComplete="off" />
      <button type="submit" aria-label="Search problems"><Search size={19} aria-hidden="true" /></button>
    </form>
  );
}

