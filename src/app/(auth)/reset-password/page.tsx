import type { Metadata } from "next";
import { EmailLinkForm } from "../email-link-form";
import { ResetPasswordForm } from "./reset-password-form";

export const metadata: Metadata = { title: "Choose a new password" };

export default async function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  const { token } = await searchParams;

  // Better Auth leaves the token out when the link is old or already used.
  return typeof token === "string" ? (
    <ResetPasswordForm token={token} />
  ) : (
    <EmailLinkForm kind="password" title="That link no longer works" />
  );
}
