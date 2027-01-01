"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { Button } from "@/components/ui/button";
import { CodeInput } from "@/components/ui/code-input";
import { Field } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { PasswordInput } from "@/components/ui/password-input";
import { authClient } from "@/lib/auth/client";
import { useAuthRequest } from "@/lib/auth/use-auth-request";
import { SITE_NAME } from "@/lib/site";
import { BackupCodes } from "../backup-codes";

type Setup = { totpURI: string; backupCodes: string[] };

/** Password, then the QR code, then the backup codes. */
export function TwoStepSetup({ isOn, isStaff }: { isOn: boolean; isStaff: boolean }) {
  const router = useRouter();
  const { pending, error, run } = useAuthRequest();
  const [setup, setSetup] = useState<Setup | null>(null);
  const [isDone, setIsDone] = useState(false);
  const [hasSaved, setHasSaved] = useState(false);

  async function handlePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = String(new FormData(event.currentTarget).get("password"));
    if (isOn) {
      const { data } = await run(() => authClient.twoFactor.disable({ password }));
      if (!data) return;
    }
    const { data } = await run(() => authClient.twoFactor.enable({ password }));
    if (data?.method === "totp") setSetup(data);
  }

  async function handleCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const codeField = event.currentTarget.elements.namedItem("code") as HTMLInputElement;
    const { data } = await run(() => authClient.twoFactor.verifyTotp({ code: codeField.value }));
    if (data) setIsDone(true);
    else codeField.select();
  }

  if (setup && isDone) {
    return (
      <Step number={3} title="Save your backup codes">
        <p>
          If you lose your phone, one of these codes lets you in. Each works once. Keep them somewhere
          other than your phone, such as on paper.
        </p>
        <BackupCodes codes={setup.backupCodes} />
        <label className="flex cursor-pointer items-center gap-2.5">
          <input
            type="checkbox"
            checked={hasSaved}
            onChange={(event) => setHasSaved(event.target.checked)}
            className="h-4 w-4 accent-ink"
          />
          I have saved these codes
        </label>
        <Button
          type="button"
          disabled={!hasSaved}
          onClick={() => {
            router.push(isStaff ? "/studio" : "/account/security");
            router.refresh();
          }}
        >
          {isStaff ? "Open Studio" : "Finish"}
        </Button>
      </Step>
    );
  }

  if (setup) {
    const key = new URL(setup.totpURI).searchParams.get("secret") ?? "";
    return (
      <Step number={2} title="Connect your phone">
        <p>
          Open an authenticator app on your phone, such as Google Authenticator or Microsoft
          Authenticator. Tap + and scan this picture.
        </p>
        <div className="rounded-lg border border-line bg-white p-3">
          <QRCodeSVG value={setup.totpURI} size={196} level="M" title="QR code for your app" />
        </div>
        <p className="text-[14px] text-muted">
          Reading this on the same phone?{" "}
          <a href={setup.totpURI} className="font-semibold text-accent hover:underline">
            Open your app
          </a>
          , or type this key into it:
          <span className="mt-1 block break-words text-[15px] tracking-wider text-ink">
            {key.match(/.{1,4}/g)?.join(" ")}
          </span>
        </p>
        <form onSubmit={handleCode} className="flex w-full max-w-xs flex-col gap-4">
          <Field label={`The 6-digit code the app shows for ${SITE_NAME}`} htmlFor="code">
            <CodeInput id="code" name="code" />
          </Field>
          {error && <Notice tone="error">{error}</Notice>}
          <Button type="submit" disabled={pending}>
            {pending ? "Checking…" : "Turn on"}
          </Button>
        </form>
      </Step>
    );
  }

  return (
    <Step number={1} title={isOn ? "Move to another phone" : "Turn on two-step sign-in"}>
      <p>
        {isOn
          ? "When you continue, the codes on your old phone stop working. Have the new phone ready."
          : isStaff
            ? "Studio needs it. Besides your password, you will type a code from an app on your phone, so that a stolen password is not enough to change the news."
            : "Besides your password, you will type a code from an app on your phone. Someone who learns your password still can’t get in."}
      </p>
      <form onSubmit={handlePassword} className="flex w-full max-w-xs flex-col gap-4">
        <Field label="Your password" htmlFor="password">
          <PasswordInput
            id="password"
            name="password"
            autoComplete="current-password"
            required
          />
        </Field>
        {error && <Notice tone="error">{error}</Notice>}
        <Button type="submit" disabled={pending}>
          {pending ? "Checking…" : "Continue"}
        </Button>
      </form>
    </Step>
  );
}

function Step({
  number,
  title,
  children,
}: {
  number: number;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex max-w-lg flex-col items-start gap-5 py-8 text-[15px] leading-relaxed text-ink">
      <div>
        <p className="text-[13.5px] text-muted">Step {number} of 3</p>
        <h2 className="mt-1 font-display text-xl font-semibold">{title}</h2>
      </div>
      {children}
    </section>
  );
}
