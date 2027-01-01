"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { authClient } from "@/lib/auth/client";
import { VERIFIED_PAGE } from "@/lib/auth/pages";
import { useAuthRequest } from "@/lib/auth/use-auth-request";
import { AuthHeading } from "./auth-heading";

const WAIT_SECONDS = 60;

const LINK = {
  sent: { title: "Check your email", before: "We sent a link to" },
  failed: { title: "The email didn’t go out", before: "We couldn’t send a link to" },
  sentEarlier: {
    title: "Confirm your email first",
    before: "When you signed up, we sent a link to",
  },
} as const;

/** Takes the place of the form after signing up, or when someone hasn't confirmed yet. */
export function CheckEmail({
  email,
  link,
  onBack,
}: {
  email: string;
  /** What became of the link. */
  link: keyof typeof LINK;
  onBack: () => void;
}) {
  const { pending, error, run } = useAuthRequest();
  const [sentAgain, setSentAgain] = useState(false);
  const [wait, setWait] = useState(link === "sent" ? WAIT_SECONDS : 0);

  useEffect(() => {
    if (wait === 0) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  async function handleSend() {
    setSentAgain(false);
    const { data } = await run(() =>
      authClient.sendVerificationEmail({ email, callbackURL: VERIFIED_PAGE })
    );
    if (data) {
      setSentAgain(true);
      setWait(WAIT_SECONDS);
    }
  }

  return (
    <>
      <AuthHeading title={LINK[link].title}>
        {LINK[link].before} <strong className="break-words font-semibold text-ink">{email}</strong>.{" "}
        {link === "failed"
          ? "You need it to confirm that the address is yours. Try again in a few minutes."
          : "Open it to confirm that the address is yours, then sign in."}
      </AuthHeading>

      <div className="flex flex-col gap-4">
        {error && <Notice tone="error">{error}</Notice>}
        {sentAgain && <Notice tone="success">We sent you a new link.</Notice>}
        <Button type="button" variant="secondary" disabled={pending || wait > 0} onClick={handleSend}>
          {pending ? "Sending…" : wait > 0 ? `Send it again in ${wait}s` : "Send a new link"}
        </Button>
      </div>

      <p className="mt-6 text-sm leading-relaxed text-muted">
        {link !== "failed" && "If it isn’t there in a few minutes, look in your spam folder. "}
        Wrong address?{" "}
        <button
          type="button"
          onClick={onBack}
          className="cursor-pointer font-semibold text-accent hover:underline"
        >
          Go back
        </button>
      </p>
    </>
  );
}
