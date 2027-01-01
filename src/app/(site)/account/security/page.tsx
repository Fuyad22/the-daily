import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { and, desc, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { session } from "@/db/schema";
import { auth } from "@/lib/auth";
import { getCurrentSession, isStaff } from "@/lib/auth/dal";
import { describeDevice } from "@/lib/device";
import { formatRelativeTime } from "@/lib/format";
import { Section } from "@/components/ui/section";
import { DeviceList } from "./device-list";
import { PasswordForm } from "./password-form";
import { TwoStepSettings } from "./two-step-settings";

export const metadata: Metadata = { title: "Security" };

export default async function SecurityPage() {
  const current = await getCurrentSession();
  if (!current) redirect("/login?next=/account/security");
  const { user } = current;

  const [devices, backupCodesLeft] = await Promise.all([
    db.query.session.findMany({
      where: and(eq(session.userId, user.id), gt(session.expiresAt, new Date())),
      columns: { id: true, userAgent: true, createdAt: true },
      // The one in use first, then the newest.
      orderBy: [desc(eq(session.id, current.session.id)), desc(session.createdAt)],
    }),
    user.twoFactorEnabled
      ? auth.api
          .viewBackupCodes({ body: { userId: user.id } })
          .then(({ backupCodes }) => backupCodes.length)
      : 0,
  ]);

  return (
    <>
      <Section title="Password">
        <PasswordForm />
      </Section>
      <Section title="Two-step sign-in">
        <TwoStepSettings
          isOn={Boolean(user.twoFactorEnabled)}
          isStaff={isStaff(user)}
          backupCodesLeft={backupCodesLeft}
        />
      </Section>
      <Section title="Devices">
        <DeviceList
          devices={devices.map(({ id, userAgent, createdAt }) => ({
            id,
            name: describeDevice(userAgent),
            signedIn: formatRelativeTime(createdAt),
            isCurrent: id === current.session.id,
          }))}
        />
      </Section>
    </>
  );
}
