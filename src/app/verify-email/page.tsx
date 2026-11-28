import type { Metadata } from "next";

import { AccountEmailForm } from "@/components/account/account-email-form";
import { Container } from "@/components/shared/container";

export const metadata: Metadata = {
  title: "Verify your email",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function VerifyEmailPage() {
  return (
    <Container className="studio-page grid items-center gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:gap-20">
      <header className="animate-fade-up">
        <h1 className="studio-title">Verify your email.</h1>
        <p className="studio-lead mt-5">Confirm you can receive account emails at this address.</p>
      </header>
      <AccountEmailForm mode="verify" />
    </Container>
  );
}

