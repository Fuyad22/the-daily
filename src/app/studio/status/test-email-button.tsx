"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { sendMeATestEmail } from "./actions";

export function TestEmailButton({ email }: { email: string }) {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<{ error: string | null } | null>(null);

  function handleClick() {
    startTransition(async () => {
      try {
        setResult(await sendMeATestEmail());
      } catch {
        setResult({ error: "That didn’t work. Check your connection and try again." });
      }
    });
  }

  return (
    <>
      <Button type="button" variant="secondary" disabled={pending} onClick={handleClick}>
        {pending ? "Sending…" : "Send me a test email"}
      </Button>
      {result && !pending && (
        <Notice tone={result.error ? "error" : "success"} className="break-words">
          {result.error ?? `Sent to ${email}. If it isn’t there in a minute, look in your spam folder.`}
        </Notice>
      )}
    </>
  );
}
