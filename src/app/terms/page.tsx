import type { Metadata } from "next";
import { InfoBlock, InfoPage } from "@/components/shared/info-page";

export const metadata: Metadata = { title: "Community terms", description: "Participation guidelines for SolveSphere." };

export default function TermsPage() {
  return (
    <InfoPage title="Community terms." description="Keep SolveSphere useful for people working through real problems.">
      <InfoBlock title="Post with care">
        <p>Describe real situations and share material you have permission to publish. Leave out personal information, threats, harassment, and spam. Use the report form to flag posts that need review.</p>
      </InfoBlock>
      <InfoBlock title="Check before you adopt">
        <p>Treat software listings, AI recommendations, and community suggestions as starting points. Confirm current capabilities and terms with the software provider before relying on a tool.</p>
      </InfoBlock>
      <InfoBlock title="Respect other members">
        <p>Discuss the work and avoid personal attacks. Use the community to compare workarounds, document what you learned, and mark your own submissions solved when appropriate.</p>
      </InfoBlock>
    </InfoPage>
  );
}

