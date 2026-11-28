import type { Metadata } from "next";
import { InfoBlock, InfoPage } from "@/components/shared/info-page";

export const metadata: Metadata = { title: "Privacy", description: "How SolveSphere handles account data, public posts and AI requests." };

export default function PrivacyPage() {
  return (
    <InfoPage title="Privacy." description="What SolveSphere stores and what other people can see.">
      <InfoBlock title="Your account and library">
        <p>SolveSphere stores your email, display name, password hash, active sessions, and what you save. Your library and account email are private. A session cookie keeps you signed in.</p>
        <p>Account emails are delivered through the configured mail service. SolveSphere stores hashes of temporary verification and recovery links until they’re used or replaced.</p>
      </InfoBlock>
      <InfoBlock title="Problems, discussions and reports">
        <p>Problem descriptions and discussion replies are public. Guest votes and replies use a browser identifier. Problems posted while signed in can be managed from your private library, including anonymous posts. Reports are available to authorized moderators.</p>
      </InfoBlock>
      <InfoBlock title="AI recommendations">
        <p>When you request recommendations, the text in the form is sent to OpenAI along with the directory’s tool descriptions. Review it first and leave out personal or confidential information.</p>
      </InfoBlock>
      <InfoBlock title="External software">
        <p>The directory links to software providers’ own websites. Those services handle your information according to their own policies.</p>
      </InfoBlock>
    </InfoPage>
  );
}

