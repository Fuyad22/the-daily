"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { PasswordInput } from "@/components/ui/password-input";
import { authClient } from "@/lib/auth/client";
import { useAuthRequest } from "@/lib/auth/use-auth-request";
import { AuthHeading } from "../auth-heading";
import { EmailLinkForm } from "../email-link-form";

export function ResetPasswordForm({ token }: { token: string }) {
  const { pending, error, run } = useAuthRequest();
  const [outcome, setOutcome] = useState<"changed" | "expired" | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const newPassword = String(new FormData(event.currentTarget).get("password"));
    const { data, code } = await run(() => authClient.resetPassword({ newPassword, token }));
    if (data) setOutcome("changed");
    else if (code === "INVALID_TOKEN") setOutcome("expired");
  }

  if (outcome === "expired") {
    return <EmailLinkForm kind="password" title="That link no longer works" />;
  }

  if (outcome === "changed") {
    return (
      <>
        <AuthHeading title="Your password is changed">
          You are signed out on every device. Sign in with the new password.
        </AuthHeading>
        <Link href="/login" className={buttonVariants({ className: "w-full" })}>
          Sign in
        </Link>
      </>
    );
  }

  return (
    <>
      <AuthHeading title="Choose a new password" />
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {error && <Notice tone="error">{error}</Notice>}
        <Field
          label="New password"
          htmlFor="password"
          hint="At least 8 characters. A few unrelated words work well."
        >
          <PasswordInput
            id="password"
            name="password"
            autoComplete="new-password"
            minLength={8}
            maxLength={128}
            aria-describedby="password-hint"
            required
          />
        </Field>
        <Button type="submit" disabled={pending} className="mt-2">
          {pending ? "Saving…" : "Change password"}
        </Button>
      </form>
    </>
  );
}
