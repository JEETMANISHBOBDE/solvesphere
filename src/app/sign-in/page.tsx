import type { Metadata } from "next";
import { SignInForm } from "@/components/account/sign-in-form";
import { Container } from "@/components/shared/container";
import { safeReturnPath } from "@/lib/api/account";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to save problems and software in your SolveSphere library.",
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string | string[]; next?: string | string[] }>;
}) {
  const { mode, next } = await searchParams;
  const register = mode === "register";

  return (
    <Container className="studio-page grid items-center gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:gap-20">
      <div className="animate-fade-up">
        <h1 className="studio-title">{register ? "Make it yours." : "Welcome back."}</h1>
        <p className="studio-lead mt-5">Keep the problems you care about and the tools you want to try in one private library.</p>
      </div>
      <SignInForm key={mode === "register" ? "register" : "login"} next={safeReturnPath(next)} register={register} />
    </Container>
  );
}

