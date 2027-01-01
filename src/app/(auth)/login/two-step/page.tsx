import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/dal";
import { safeNext } from "@/lib/safe-next";
import { TwoStepForm } from "./two-step-form";

export const metadata: Metadata = { title: "Enter your code" };

export default async function TwoStepPage({ searchParams }: PageProps<"/login/two-step">) {
  const next = safeNext((await searchParams).next);
  if (await getCurrentUser()) redirect(next ?? "/");

  return <TwoStepForm next={next} />;
}
