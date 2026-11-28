import type { Metadata } from "next";
import { CommunityFeed } from "@/components/community/community-feed";

export const metadata: Metadata = {
  title: "Community",
  description: "Find active discussions and see what SolveSphere members have worked through together.",
};

export default function CommunityPage() {
  return <CommunityFeed />;
}

