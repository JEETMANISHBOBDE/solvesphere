"use client";

import { useState } from "react";
import { Share2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function ProblemShare({ id, title }: { id: number; title: string }) {
  const [message, setMessage] = useState("");
  const [manualLink, setManualLink] = useState("");

  async function share() {
    const url = new URL(`/problems/${id}`, window.location.origin).href;
    setMessage("");
    setManualLink("");

    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setMessage("Problem link copied.");
    } catch {
      setManualLink(url);
      setMessage("Copy this link to share the problem.");
    }
  }

  return (
    <div>
      <Button type="button" variant="secondary" onClick={share} className="w-full">
        <Share2 className="size-4" aria-hidden="true" />
        Share this Problem
      </Button>
      {message && <p role="status" className="mt-2 text-sm text-muted-foreground">{message}</p>}
      {manualLink && (
        <Input
          aria-label="Problem share link"
          className="mt-2"
          value={manualLink}
          onFocus={(event) => event.currentTarget.select()}
          readOnly
        />
      )}
    </div>
  );
}
