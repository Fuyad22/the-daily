"use server";

import { revalidatePath } from "next/cache";
import { and, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { session } from "@/db/schema";
import { getCurrentSession } from "@/lib/auth/dal";
import { forgetTrustedDevices } from "@/lib/auth/two-step";

/** Signs out one of your own devices, or all of them except the one you are using. */
export async function signOutDevices(sessionId?: string): Promise<{ error: string } | void> {
  const current = await getCurrentSession();
  if (!current) return { error: "You are signed out. Sign in again." };

  await db
    .delete(session)
    .where(
      and(
        eq(session.userId, current.user.id),
        ne(session.id, current.session.id),
        sessionId ? eq(session.id, sessionId) : undefined
      )
    );
  if (!sessionId) await forgetTrustedDevices(current.user.id);

  revalidatePath("/account/security");
}
