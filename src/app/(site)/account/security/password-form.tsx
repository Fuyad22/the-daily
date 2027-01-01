"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { PasswordInput } from "@/components/ui/password-input";
import { authClient } from "@/lib/auth/client";
import { useAuthRequest } from "@/lib/auth/use-auth-request";

export function PasswordForm() {
  const router = useRouter();
  const { pending, error, run } = useAuthRequest();
  const [changed, setChanged] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    setChanged(false);
    const { data } = await run(() =>
      authClient.changePassword({
        currentPassword: String(form.get("current")),
        newPassword: String(form.get("new")),
        revokeOtherSessions: true,
      })
    );
    if (data) {
      formElement.reset();
      setChanged(true);
      router.refresh();
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full max-w-sm flex-col gap-4">
      {error && <Notice tone="error">{error}</Notice>}
      {changed && (
        <Notice tone="success">
          Your password is changed. Your other devices have been signed out.
        </Notice>
      )}
      <Field label="Current password" htmlFor="current">
        <PasswordInput id="current" name="current" autoComplete="current-password" required />
      </Field>
      <Field label="New password" htmlFor="new" hint="At least 8 characters.">
        <PasswordInput
          id="new"
          name="new"
          autoComplete="new-password"
          minLength={8}
          maxLength={128}
          aria-describedby="new-hint"
          required
        />
      </Field>
      <Button type="submit" variant="secondary" disabled={pending} className="self-start">
        {pending ? "Saving…" : "Change password"}
      </Button>
    </form>
  );
}
