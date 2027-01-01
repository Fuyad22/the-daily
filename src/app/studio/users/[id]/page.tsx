import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActivityList } from "@/components/studio/activity-list";
import { Notice } from "@/components/ui/notice";
import { Section } from "@/components/ui/section";
import { listActivity } from "@/lib/activity";
import { isStaff, requireRole, roleLabel, roleOf } from "@/lib/auth/dal";
import { emailReach } from "@/lib/email";
import { formatArticleDate } from "@/lib/format";
import { getPerson } from "@/lib/users/data";
import { PersonMarks } from "../person-marks";
import { EmailControls, SignInControls, SuspensionControls } from "./person-controls";
import { RoleForm } from "./role-form";

export const metadata: Metadata = { title: "User" };

export default async function PersonPage({ params }: PageProps<"/studio/users/[id]">) {
  const me = await requireRole(["super_admin"]);
  const { id } = await params;
  const person = await getPerson(id);
  if (!person) notFound();

  const { entries } = await listActivity({ personId: id });
  const isMe = person.id === me.id;
  const role = roleOf(person);
  const counts = [
    person.articles > 0 && `${person.articles} ${person.articles === 1 ? "article" : "articles"}`,
    person.comments > 0 && `${person.comments} ${person.comments === 1 ? "comment" : "comments"}`,
  ].filter(Boolean);

  return (
    <div className="max-w-3xl">
      <Link href="/studio/users" className="text-sm text-muted hover:text-ink">
        Users
      </Link>
      <h1 className="mt-1 font-display text-2xl font-semibold text-ink">{person.name}</h1>
      <p className="mt-1 break-all text-[15px] text-ink">{person.email}</p>
      <p className="mt-1 text-[15px] text-muted">
        Joined {formatArticleDate(person.createdAt)}
        {counts.length > 0 && `, ${counts.join(" and ")}`}
      </p>
      <PersonMarks person={person} />

      {isMe ? (
        <Notice className="mt-6">
          This is you: a {roleLabel(role)}. Another Super Admin can change your role. Your name,
          password and phone are in{" "}
          <Link href="/account" className="font-semibold text-accent hover:underline">
            your account
          </Link>
          .
        </Notice>
      ) : (
        <div className="mt-4">
          <Section title="Role">
            <RoleForm key={role} id={person.id} name={person.name} role={role} />
          </Section>
          {!person.emailVerified && (
            <Section title="Email address">
              <p>
                They haven’t opened the link in the confirmation email yet, so they can’t sign in.
              </p>
              {emailReach() !== "everyone" && (
                <Notice tone="warning">
                  Emails don’t reach other people yet. See{" "}
                  <Link href="/studio/status" className="font-semibold underline">
                    Site status
                  </Link>
                  .
                </Notice>
              )}
              <EmailControls id={person.id} email={person.email} />
            </Section>
          )}
          <Section title="Signing in">
            <p>
              {person.devices === 0
                ? "Not signed in anywhere."
                : `Signed in on ${person.devices} ${person.devices === 1 ? "device" : "devices"}.`}{" "}
              Two-step sign-in is {person.twoFactorEnabled ? "on" : "off"}
              {!person.twoFactorEnabled && isStaff(person)
                ? ", so Studio stays closed to them until they set it up."
                : "."}
            </p>
            <SignInControls
              id={person.id}
              name={person.name}
              hasTwoStep={Boolean(person.twoFactorEnabled)}
              isSignedIn={person.devices > 0}
            />
          </Section>
          <Section title="Suspension">
            {person.banned ? (
              <p>
                Suspended: they can’t sign in.
                {person.banReason && ` Reason: ${person.banReason}`}
              </p>
            ) : (
              <p>A suspended person can’t sign in or comment. Their articles and comments stay.</p>
            )}
            <SuspensionControls id={person.id} name={person.name} isSuspended={!!person.banned} />
          </Section>
        </div>
      )}

      {entries.length > 0 && (
        <section aria-labelledby="activity" className="mt-8">
          <h2 id="activity" className="mb-4 font-display text-lg font-semibold text-ink">
            Activity
          </h2>
          <ActivityList entries={entries.slice(0, 20)} />
        </section>
      )}
    </div>
  );
}
