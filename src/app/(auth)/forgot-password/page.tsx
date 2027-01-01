import type { Metadata } from "next";
import { EmailLinkForm } from "../email-link-form";

export const metadata: Metadata = { title: "Forgot your password?" };

export default function ForgotPasswordPage() {
  return <EmailLinkForm kind="password" title="Forgot your password?" />;
}
