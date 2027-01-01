"use client";

import { useState } from "react";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { ROLE_DESCRIPTIONS, ROLES, roleLabel, type Role } from "@/lib/auth/roles";
import { changeRole } from "@/lib/users/actions";

export function RoleForm({ id, name, role }: { id: string; name: string; role: Role }) {
  const [choice, setChoice] = useState(role);

  return (
    <>
      <fieldset className="flex flex-col gap-3">
        <legend className="sr-only">Role of {name}</legend>
        {ROLES.map((option) => (
          <label key={option} className="flex cursor-pointer items-start gap-3">
            <input
              type="radio"
              name="role"
              value={option}
              checked={option === choice}
              onChange={() => setChoice(option)}
              className="mt-1.5 h-4 w-4 shrink-0 accent-ink"
            />
            <span>
              <span className="block font-medium">{roleLabel(option)}</span>
              <span className="block text-[13.5px] text-muted">{ROLE_DESCRIPTIONS[option]}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <ConfirmButton
        label="Change role"
        title={`Change ${name} to ${roleLabel(choice)}?`}
        confirmLabel="Change role"
        disabled={choice === role}
        onConfirm={() => changeRole(id, choice)}
      >
        <p>{ROLE_DESCRIPTIONS[choice]}</p>
        {choice === "super_admin" && (
          <p className="font-semibold text-danger">
            They will be able to change everyone’s role, yours included.
          </p>
        )}
        {role === "reader" && (
          <p>The first time they open Studio, they set up two-step sign-in on their phone.</p>
        )}
      </ConfirmButton>
    </>
  );
}
