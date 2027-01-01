import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser, isStaff } from "@/lib/auth/dal";
import { TwoStepSetup } from "./two-step-setup";

export const metadata: Metadata = { title: "Set up two-step sign-in" };

export default async function TwoStepSetupPage({
  searchParams,
}: PageProps<"/account/security/two-step">) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/account/security/two-step");

  const isOn = Boolean(user.twoFactorEnabled);
  const { change } = await searchParams;
  if (isOn && !change) redirect("/account/security");

  return <TwoStepSetup isOn={isOn} isStaff={isStaff(user)} />;
}
