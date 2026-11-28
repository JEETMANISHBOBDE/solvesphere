import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { InfoBlock, InfoPage } from "@/components/shared/info-page";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = { title: "About SolveSphere", description: siteConfig.description };

export default function AboutPage() {
  return (
    <InfoPage title="Start with the problem." description={siteConfig.tagline}>
      <InfoBlock title="Talk to people facing it">
        <p>People share the details behind everyday challenges. Read how others approach a problem, suggest something they can try, or share what you’ve already ruled out.</p>
        <Link href="/community" className="studio-link text-primary">Visit the community <ArrowUpRight size={16} aria-hidden="true" /></Link>
      </InfoBlock>
      <InfoBlock title="Test an existing tool">
        <p>Browse the tool directory and compare software by the job you’re trying to get done. Signed-in members can request a shortlist when AI recommendations are enabled.</p>
        <Link href="/solutions" className="studio-link text-primary">Browse tools <ArrowUpRight size={16} aria-hidden="true" /></Link>
      </InfoBlock>
      <InfoBlock title="Find gaps worth working on">
        <p>Browse unsolved problems to find where workarounds still fall short. Ask what people have tried before deciding what to build next.</p>
        <Link href="/problems?status=unsolved" className="studio-link text-primary">Explore unsolved problems <ArrowUpRight size={16} aria-hidden="true" /></Link>
      </InfoBlock>
    </InfoPage>
  );
}

