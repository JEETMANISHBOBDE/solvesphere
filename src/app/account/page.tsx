import type { Metadata } from "next";
import { Library } from "@/components/account/library";

export const metadata: Metadata = { title: "My library", robots: { index: false, follow: false } };

export default function AccountPage() {
  return <Library />;
}

