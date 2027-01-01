"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { PasswordInput } from "@/components/ui/password-input";
import { authClient } from "@/lib/auth/client";
import { VERIFIED_PAGE } from "@/lib/auth/pages";
import { useAuthRequest } from "@/lib/auth/use-auth-request";
import { AuthHeading } from "../auth-heading";
import { CheckEmail } from "../check-email";

export function SignupForm() {
  const { pending, error, setError, run } = useAuthRequest();
  const [account, setAccount] = useState<{ email: string; link: "sent" | "failed" } | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email"));
    const { data, code } = await run(() =>
      authClient.signUp.email({
        name: String(form.get("name")).trim(),
        email,
        password: String(form.get("password")),
        callbackURL: VERIFIED_PAGE,
      })
    );
    if (data) {
      setAccount({ email, link: "sent" });
    } else if (code === "EMAIL_NOT_SENT") {
      // The account is there. Only the email is missing.
      setError(null);
      setAccount({ email, link: "failed" });
    }
  }

  if (account) return <CheckEmail {...account} onBack={() => setAccount(null)} />;

  return (
    <>
      <AuthHeading title="Create an account">
        A free account lets you comment on articles and manage a subscription.
      </AuthHeading>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {error && <Notice tone="error">{error}</Notice>}
        <Field label="Name" htmlFor="name" hint="Shown beside your comments.">
          <Input
            id="name"
            name="name"
            autoComplete="name"
            maxLength={80}
            pattern=".*\S.*"
            title="Your name"
            aria-describedby="name-hint"
            required
          />
        </Field>
        <Field label="Email" htmlFor="email">
          <Input id="email" name="email" type="email" autoComplete="email" required />
        </Field>
        <Field
          label="Password"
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
          {pending ? "Creating account…" : "Create account"}
        </Button>
      </form>
      <p className="mt-6 text-sm text-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-accent hover:underline">
          Sign in
        </Link>
      </p>
    </>
  );
}
