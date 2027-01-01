"use client";

import { useState } from "react";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import {
  confirmEmailByHand,
  resetTwoStep,
  restorePerson,
  sendConfirmationLink,
  sendPasswordLink,
  signOutEverywhere,
  suspendPerson,
} from "@/lib/users/actions";

export function EmailControls({ id, email }: { id: string; email: string }) {
  const [sent, setSent] = useState(false);

  return (
    <>
      <div className="flex flex-wrap gap-3">
        <ConfirmButton
          label="Send the link again"
          title="Send the confirmation email again?"
          confirmLabel="Send it"
          onConfirm={async () => {
            const result = await sendConfirmationLink(id);
            if (!result) setSent(true);
            return result;
          }}
        >
          <p>
            It goes to <span className="break-all">{email}</span>.
          </p>
        </ConfirmButton>
        <ConfirmButton
          label="Confirm it myself"
          title="Confirm this address yourself?"
          confirmLabel="Confirm address"
          onConfirm={() => confirmEmailByHand(id)}
        >
          <p>
            Only do this if you are sure that <span className="break-all">{email}</span> belongs to
            this person.
          </p>
        </ConfirmButton>
      </div>
      {sent && <Notice tone="success">The email is on its way.</Notice>}
    </>
  );
}

export function SignInControls({
  id,
  name,
  hasTwoStep,
  isSignedIn,
}: {
  id: string;
  name: string;
  hasTwoStep: boolean;
  isSignedIn: boolean;
}) {
  const [sent, setSent] = useState(false);

  return (
    <>
      <div className="flex flex-wrap gap-3">
        <ConfirmButton
          label="Send a password link"
          title={`Send ${name} a password link?`}
          confirmLabel="Send it"
          onConfirm={async () => {
            const result = await sendPasswordLink(id);
            if (!result) setSent(true);
            return result;
          }}
        >
          <p>
            They get an email with a link to choose a new password. The old one works until they do.
          </p>
        </ConfirmButton>
        {isSignedIn && (
          <ConfirmButton
            label="Sign out everywhere"
            title={`Sign ${name} out everywhere?`}
            confirmLabel="Sign them out"
            onConfirm={() => signOutEverywhere(id)}
          >
            <p>They have to sign in again on every device. Use this when a phone or laptop is lost.</p>
          </ConfirmButton>
        )}
        {hasTwoStep && (
          <ConfirmButton
            label="Reset two-step sign-in"
            title={`Reset two-step sign-in for ${name}?`}
            confirmLabel="Reset it"
            danger
            onConfirm={() => resetTwoStep(id)}
          >
            <p>
              For someone who lost both their phone and their backup codes. Until they set it up
              again, their password alone is enough to sign in, so first make sure that it is really
              them asking.
            </p>
          </ConfirmButton>
        )}
      </div>
      {sent && <Notice tone="success">The password link is on its way.</Notice>}
    </>
  );
}

export function SuspensionControls({
  id,
  name,
  isSuspended,
}: {
  id: string;
  name: string;
  isSuspended: boolean;
}) {
  return isSuspended ? (
    <ConfirmButton
      label="Lift the suspension"
      title={`Let ${name} sign in again?`}
      confirmLabel="Lift it"
      onConfirm={() => restorePerson(id)}
    >
      <p>They keep the role they had.</p>
    </ConfirmButton>
  ) : (
    <ConfirmButton
      label="Suspend"
      title={`Suspend ${name}?`}
      confirmLabel="Suspend"
      danger
      onConfirm={(form) => suspendPerson(id, String(form.get("reason")))}
    >
      <p>They are signed out at once and can’t sign in until you lift it.</p>
      <Field label="Reason, for your own records" htmlFor="reason">
        <Input id="reason" name="reason" maxLength={300} />
      </Field>
    </ConfirmButton>
  );
}
