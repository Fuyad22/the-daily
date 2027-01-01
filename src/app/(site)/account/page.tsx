import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser, isStaff, roleLabel, roleOf } from "@/lib/auth/dal";
import { ROLE_DESCRIPTIONS } from "@/lib/auth/roles";
import { NameForm } from "./name-form";
import { Section } from "@/components/ui/section";
import { SignOutButton } from "./sign-out-button";

export default async function AccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/account");

  const role = roleOf(user);

  return (
    <>
      <Section title="Name">
        <NameForm name={user.name} />
      </Section>
      <Section title="Email">
        <p className="break-all">{user.email}</p>
      </Section>
      {isStaff(user) && (
        <Section title="Your role">
          <p>
            <strong className="font-semibold">{roleLabel(role)}.</strong> {ROLE_DESCRIPTIONS[role]}
          </p>
          <Link href="/studio" className="font-semibold text-accent hover:underline">
            Open Studio
          </Link>
        </Section>
      )}
      <Section title="This device">
        <SignOutButton />
      </Section>
    </>
  );
}
