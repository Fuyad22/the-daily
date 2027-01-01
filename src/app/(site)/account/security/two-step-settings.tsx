"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { Field } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { PasswordInput } from "@/components/ui/password-input";
import { authClient } from "@/lib/auth/client";
import { authMessage } from "@/lib/auth/messages";
import { BackupCodes } from "./backup-codes";

export function TwoStepSettings({
  isOn,
  isStaff,
  backupCodesLeft,
}: {
  isOn: boolean;
  isStaff: boolean;
  backupCodesLeft: number;
}) {
  const router = useRouter();
  const [newCodes, setNewCodes] = useState<string[] | null>(null);

  if (!isOn) {
    return (
      <>
        <p>
          Besides your password, you type a code from an app on your phone. Someone who learns your
          password still can’t get in.
        </p>
        {isStaff && <Notice tone="warning">Studio stays closed until you turn this on.</Notice>}
        <Link href="/account/security/two-step" className={buttonVariants()}>
          Turn on two-step sign-in
        </Link>
      </>
    );
  }

  return (
    <>
      <p>
        <strong className="font-semibold">On.</strong> You type a code from your phone when you sign
        in.{" "}
        {!newCodes &&
          (backupCodesLeft === 0
            ? "You have no backup codes left."
            : `You have ${backupCodesLeft} backup ${backupCodesLeft === 1 ? "code" : "codes"} left.`)}
      </p>
      {newCodes ? (
        <>
          <Notice tone="success">
            These are your new backup codes. The old ones have stopped working.
          </Notice>
          <BackupCodes codes={newCodes} />
        </>
      ) : (
        backupCodesLeft < 3 && (
          <Notice tone="warning">
            Make new backup codes soon. Without them you can’t sign in if you lose your phone.
          </Notice>
        )
      )}
      <div className="flex flex-wrap gap-3">
        <ConfirmButton
          label="New backup codes"
          title="Make new backup codes?"
          confirmLabel="Make new codes"
          onConfirm={async (form) => {
            const { data, error } = await authClient.twoFactor.generateBackupCodes({
              password: String(form.get("password")),
            });
            if (error) return { error: authMessage(error) };
            setNewCodes(data.backupCodes);
          }}
        >
          <p>The codes you saved before will stop working.</p>
          <PasswordField id="codes-password" />
        </ConfirmButton>
        <Link
          href="/account/security/two-step?change=1"
          className={buttonVariants({ variant: "secondary" })}
        >
          Use another phone
        </Link>
        {!isStaff && (
          <ConfirmButton
            label="Turn off"
            title="Turn off two-step sign-in?"
            confirmLabel="Turn off"
            danger
            onConfirm={async (form) => {
              const { error } = await authClient.twoFactor.disable({
                password: String(form.get("password")),
              });
              if (error) return { error: authMessage(error) };
              setNewCodes(null);
              router.refresh();
            }}
          >
            <p>Your password alone will be enough to sign in.</p>
            <PasswordField id="off-password" />
          </ConfirmButton>
        )}
      </div>
      {isStaff && (
        <p className="text-[13.5px] text-muted">
          It can’t be turned off while you work here, because Studio needs it.
        </p>
      )}
    </>
  );
}

function PasswordField({ id }: { id: string }) {
  return (
    <Field label="Your password" htmlFor={id}>
      <PasswordInput id={id} name="password" autoComplete="current-password" required />
    </Field>
  );
}
