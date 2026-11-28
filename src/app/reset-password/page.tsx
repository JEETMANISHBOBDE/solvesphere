import type { Metadata } from "next";

import { AccountEmailForm } from "@/components/account/account-email-form";
import { Container } from "@/components/shared/container";

export const metadata: Metadata = {
  title: "Reset your password",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function ResetPasswordPage() {
  return (
    <Container className="studio-page grid items-center gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:gap-20">
      <header className="animate-fade-up">
        <h1 className="studio-title">Reset your password.</h1>
        <p className="studio-lead mt-5">Use a temporary email link to get back into your library.</p>
      </header>
      <AccountEmailForm mode="reset" />
    </Container>
  );
}

