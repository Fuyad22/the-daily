"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { CodeInput } from "@/components/ui/code-input";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { authClient } from "@/lib/auth/client";
import { isStaff } from "@/lib/auth/roles";
import { useAuthRequest } from "@/lib/auth/use-auth-request";
import { SITE_NAME } from "@/lib/site";
import { AuthHeading } from "../../auth-heading";

// After any of these the code can't be tried again without the password.
const START_AGAIN = new Set(["INVALID_TWO_FACTOR_COOKIE", "TOO_MANY_ATTEMPTS_REQUEST_NEW_CODE"]);

/** A backup code as it was given out, even if typed with capitals, spaces or no hyphen. */
function tidyBackupCode(typed: string): string {
  const characters = typed.toLowerCase().replace(/[^a-z0-9]/g, "");
  return `${characters.slice(0, 5)}-${characters.slice(5)}`;
}

export function TwoStepForm({ next }: { next: string | null }) {
  const router = useRouter();
  const { pending, error, setError, run } = useAuthRequest();
  const [withBackupCode, setWithBackupCode] = useState(false);
  const [mustStartAgain, setMustStartAgain] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const codeField = event.currentTarget.elements.namedItem("code") as HTMLInputElement;
    const form = new FormData(event.currentTarget);
    const code = String(form.get("code")).trim();
    const trustDevice = form.get("trust") === "on";
    const { data, code: problem } = await run(() =>
      withBackupCode
        ? authClient.twoFactor.verifyBackupCode({ code: tidyBackupCode(code), trustDevice })
        : authClient.twoFactor.verifyTotp({ code, trustDevice })
    );

    if (data) {
      router.push(next ?? (isStaff(data.user) ? "/studio" : "/"));
      router.refresh();
    } else if (problem && START_AGAIN.has(problem)) {
      setMustStartAgain(true);
    } else {
      // The next thing they type replaces the wrong code.
      codeField.select();
    }
  }

  return (
    <>
      <AuthHeading title={withBackupCode ? "Enter a backup code" : "Enter your code"}>
        {withBackupCode
          ? "Use one of the codes you saved when you set up two-step sign-in. Each works once."
          : `Open the authenticator app on your phone and type the 6-digit code it shows for ${SITE_NAME}.`}
      </AuthHeading>

      {mustStartAgain ? (
        <div className="flex flex-col gap-5">
          <Notice tone="error">{error}</Notice>
          <Link
            href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`}
            className="font-semibold text-accent hover:underline"
          >
            Sign in again
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && <Notice tone="error">{error}</Notice>}
          {withBackupCode ? (
            <Field label="Backup code" htmlFor="backup-code" hint="It looks like this: k7mqx-3vrtp">
              <Input
                id="backup-code"
                name="code"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                autoFocus
                required
                className="tracking-widest"
              />
            </Field>
          ) : (
            <Field label="6-digit code" htmlFor="code">
              <CodeInput id="code" name="code" autoFocus />
            </Field>
          )}
          <label className="flex cursor-pointer items-center gap-2.5 text-[14.5px] text-ink">
            <input type="checkbox" name="trust" className="h-4 w-4 accent-ink" />
            Don’t ask again on this device for 30 days
          </label>
          <Button type="submit" disabled={pending} className="mt-2">
            {pending ? "Checking…" : "Continue"}
          </Button>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setWithBackupCode(!withBackupCode);
            }}
            className="cursor-pointer self-start text-sm font-semibold text-accent hover:underline"
          >
            {withBackupCode ? "Use the code from my app" : "I don’t have my phone"}
          </button>
        </form>
      )}
    </>
  );
}
