"use server";

import { requireRole } from "@/lib/auth/dal";
import { sendTestEmail } from "@/lib/email";
import { isRateLimited } from "@/lib/rate-limit";

/** Sends an email to whoever asks, and reports what the email service answered. */
export async function sendMeATestEmail(): Promise<{ error: string | null }> {
  const user = await requireRole(["super_admin"]);
  if (await isRateLimited(`test-email:${user.id}`, 3, 300)) {
    return { error: "You sent a few just now. Wait five minutes." };
  }
  return sendTestEmail(user);
}
