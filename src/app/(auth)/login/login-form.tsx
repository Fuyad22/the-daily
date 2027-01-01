"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { PasswordInput } from "@/components/ui/password-input";
import { authClient } from "@/lib/auth/client";
import { isStaff } from "@/lib/auth/roles";
import { useAuthRequest } from "@/lib/auth/use-auth-request";
import { AuthHeading } from "../auth-heading";
import { CheckEmail } from "../check-email";

export function LoginForm({ next }: { next: string | null }) {
  const router = useRouter();
  const { pending, error, setError, run } = useAuthRequest();
  const [unconfirmedEmail, setUnconfirmedEmail] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email"));
    const { data, code } = await run(() =>
      authClient.signIn.email({ email, password: String(form.get("password")) })
    );

    if (code === "EMAIL_NOT_VERIFIED") {
      setError(null);
      setUnconfirmedEmail(email);
    } else if (data && "twoFactorRedirect" in data) {
      router.push(`/login/two-step${next ? `?next=${encodeURIComponent(next)}` : ""}`);
    } else if (data) {
      router.push(next ?? (isStaff(data.user) ? "/studio" : "/"));
      router.refresh();
    }
  }

  if (unconfirmedEmail) {
    return (
      <CheckEmail
        email={unconfirmedEmail}
        link="sentEarlier"
        onBack={() => setUnconfirmedEmail(null)}
      />
    );
  }

  return (
    <>
      <AuthHeading title="Sign in" />
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {error && <Notice tone="error">{error}</Notice>}
        <Field label="Email" htmlFor="email">
          <Input id="email" name="email" type="email" autoComplete="email" required />
        </Field>
        <Field
          label="Password"
          htmlFor="password"
          aside={
            <Link
              href="/forgot-password"
              className="text-[13px] font-semibold text-accent hover:underline"
            >
              Forgot it?
            </Link>
          }
        >
          <PasswordInput id="password" name="password" autoComplete="current-password" required />
        </Field>
        <Button type="submit" disabled={pending} className="mt-2">
          {pending ? "Signing in…" : "Sign in"}
        </Button>
      </form>
      <p className="mt-6 text-sm text-muted">
        New here?{" "}
        <Link href="/signup" className="font-semibold text-accent hover:underline">
          Create an account
        </Link>
      </p>
    </>
  );
}
