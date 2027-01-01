"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { authClient } from "@/lib/auth/client";
import { RESET_PAGE, VERIFIED_PAGE } from "@/lib/auth/pages";
import { useAuthRequest } from "@/lib/auth/use-auth-request";
import { AuthHeading } from "./auth-heading";

const KINDS = {
  confirm: {
    intro: "Enter the address you signed up with and we’ll send you a new link.",
    button: "Send a new link",
    // The same words whether or not there is such an account, so that nobody can
    // use this page to find out who has one.
    sent: "If that address is waiting to be confirmed, a new link is on its way. It works for 24 hours.",
    send: (email: string) =>
      authClient.sendVerificationEmail({ email, callbackURL: VERIFIED_PAGE }),
  },
  password: {
    intro: "Enter your email address and we’ll send you a link to choose a new password.",
    button: "Send the link",
    sent: "If that address has an account, a link is on its way. It works for one hour.",
    send: (email: string) =>
      authClient.requestPasswordReset({ email, redirectTo: RESET_PAGE }),
  },
};

/** Asks for an address and sends it a link. */
export function EmailLinkForm({ kind, title }: { kind: keyof typeof KINDS; title: string }) {
  const { intro, button, sent, send } = KINDS[kind];
  const { pending, error, run } = useAuthRequest();
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email"));
    const { data } = await run(() => send(email));
    if (data) setSentTo(email);
  }

  if (sentTo) {
    return (
      <>
        <AuthHeading title="Check your email">
          You entered <strong className="break-words font-semibold text-ink">{sentTo}</strong>.{" "}
          {sent}
        </AuthHeading>
        <p className="text-sm leading-relaxed text-muted">
          If it isn’t there in a few minutes, look in your spam folder or{" "}
          <button
            type="button"
            onClick={() => setSentTo(null)}
            className="cursor-pointer font-semibold text-accent hover:underline"
          >
            try again
          </button>
          .
        </p>
      </>
    );
  }

  return (
    <>
      <AuthHeading title={title}>{intro}</AuthHeading>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {error && <Notice tone="error">{error}</Notice>}
        <Field label="Email" htmlFor="email">
          <Input id="email" name="email" type="email" autoComplete="email" required />
        </Field>
        <Button type="submit" disabled={pending} className="mt-2">
          {pending ? "Sending…" : button}
        </Button>
      </form>
      <p className="mt-6 text-sm text-muted">
        <Link href="/login" className="font-semibold text-accent hover:underline">
          Back to sign in
        </Link>
      </p>
    </>
  );
}
