"use client";

import { ConfirmButton } from "@/components/ui/confirm-button";
import { signOutDevices } from "@/lib/account/actions";

type Device = { id: string; name: string; signedIn: string; isCurrent: boolean };

export function DeviceList({ devices }: { devices: Device[] }) {
  return (
    <>
      <ul className="w-full">
        {devices.map((device) => (
          <li
            key={device.id}
            className="flex items-center justify-between gap-4 border-b border-line py-3 first:pt-0 last:border-0"
          >
            <span>
              <span className="block font-medium first-letter:uppercase">{device.name}</span>
              <span className="text-[13.5px] text-muted">
                {device.isCurrent ? "The one you are using" : `Signed in ${device.signedIn}`}
              </span>
            </span>
            {!device.isCurrent && (
              <ConfirmButton
                label="Sign out"
                title={`Sign out ${device.name}?`}
                confirmLabel="Sign out"
                onConfirm={() => signOutDevices(device.id)}
              >
                <p>Whoever uses it will need your password to sign in again.</p>
              </ConfirmButton>
            )}
          </li>
        ))}
      </ul>
      {devices.length > 2 && (
        <ConfirmButton
          label="Sign out all other devices"
          title="Sign out all other devices?"
          confirmLabel="Sign them out"
          onConfirm={() => signOutDevices()}
        >
          <p>You stay signed in here. Every other device will need your password again.</p>
        </ConfirmButton>
      )}
    </>
  );
}
