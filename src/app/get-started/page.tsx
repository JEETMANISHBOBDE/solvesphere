import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { InfoBlock, InfoPage } from "@/components/shared/info-page";

export const metadata: Metadata = { title: "Get started", description: "Share a problem or make a library of the problems and tools you care about." };

export default function GetStartedPage() {
  return (
    <InfoPage title="Where do you want to start?" description="Read what others are working on, or describe the problem you’d like help with.">
      <InfoBlock title="Share a problem">
        <p>Tell the community what happens, who it affects, and what you’ve tried. Guest posts are welcome.</p>
        <Link href="/submit" className="studio-link text-primary">Open the submission form <ArrowUpRight size={16} aria-hidden="true" /></Link>
      </InfoBlock>
      <InfoBlock title="Create a private library">
        <p>Save tools and problems. Posts submitted while signed in appear in your library, where you can mark them solved or reopen them.</p>
        <Link href="/sign-in?mode=register" className="studio-link text-primary">Create an account <ArrowUpRight size={16} aria-hidden="true" /></Link>
      </InfoBlock>
    </InfoPage>
  );
}

