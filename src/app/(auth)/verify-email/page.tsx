import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { AuthHeading } from "../auth-heading";
import { EmailLinkForm } from "../email-link-form";

export const metadata: Metadata = { title: "Confirm your email" };

export default async function VerifyEmailPage({ searchParams }: PageProps<"/verify-email">) {
  const { done, error } = await searchParams;

  if (done && !error) {
    return (
      <>
        <AuthHeading title="Your email is confirmed">
          Your account is ready. Sign in with your email and password.
        </AuthHeading>
        <Link href="/login" className={buttonVariants({ className: "w-full" })}>
          Sign in
        </Link>
      </>
    );
  }

  return (
    <EmailLinkForm
      kind="confirm"
      title={
        error === "TOKEN_EXPIRED"
          ? "That link has expired"
          : error
            ? "That link doesn’t work"
            : "Confirm your email"
      }
    />
  );
}
