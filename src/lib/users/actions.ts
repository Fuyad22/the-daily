"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { session, twoFactor, user } from "@/db/schema";
import { logActivity } from "@/lib/activity";
import type { ActivityAction } from "@/lib/activity/labels";
import { auth } from "@/lib/auth";
import { requireRole, roleLabel, roleOf } from "@/lib/auth/dal";
import { RESET_PAGE, VERIFIED_PAGE } from "@/lib/auth/pages";
import { ROLES, type Role } from "@/lib/auth/roles";
import { forgetTrustedDevices } from "@/lib/auth/two-step";
import { sendSecurityNotice, sendWelcomeToStaffEmail } from "@/lib/email";

type Result = { error: string } | void;
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Person = typeof user.$inferSelect;

/**
 * Every change a Super Admin makes to someone's account goes through here: it
 * checks who is asking, makes the change and records it, all or nothing. Returns
 * the person as they were before.
 */
async function changePerson(
  id: string,
  change: (
    tx: Tx,
    person: Person
  ) => Promise<{ action: ActivityAction; detail?: Record<string, string> } | { error: string }>
): Promise<{ error: string } | { person: Person }> {
  const me = await requireRole(["super_admin"]);
  if (id === me.id) return { error: "You can’t change your own account here." };

  const result = await db.transaction(async (tx) => {
    // Held until the change is done. Without it, two Super Admins who demote each
    // other at the same moment would leave the site with none.
    const superAdmins = await tx
      .select({ id: user.id })
      .from(user)
      .where(eq(user.role, "super_admin"))
      .for("update");
    if (!superAdmins.some((admin) => admin.id === me.id)) {
      return { error: "You are no longer a Super Admin." };
    }

    const [person] = await tx.select().from(user).where(eq(user.id, id)).for("update");
    if (!person) return { error: "This person no longer has an account." };

    const outcome = await change(tx, person);
    if ("error" in outcome) return outcome;
    await logActivity({ ...outcome, actor: me, target: person }, tx);
    return { person };
  });

  revalidatePath("/studio/users", "layout");
  return result;
}

function errorOf(result: { error: string } | { person: Person }): Result {
  if ("error" in result) return { error: result.error };
}

export async function changeRole(id: string, role: Role): Promise<Result> {
  if (!ROLES.includes(role)) return { error: "Choose a role." };

  const result = await changePerson(id, async (tx, person) => {
    const previous = roleOf(person);
    if (previous === role) return { error: `${person.name} is already ${roleLabel(role)}.` };
    if (role !== "reader" && !person.emailVerified) {
      return { error: "Their email address isn’t confirmed yet. Staff need a confirmed address." };
    }
    await tx.update(user).set({ role }).where(eq(user.id, id));
    return {
      action: "user.role",
      detail: { from: roleLabel(previous), to: roleLabel(role) },
    };
  });

  if ("person" in result && roleOf(result.person) === "reader") {
    const { person } = result;
    after(() => sendWelcomeToStaffEmail(person, role));
  }
  return errorOf(result);
}

export async function confirmEmailByHand(id: string): Promise<Result> {
  return errorOf(
    await changePerson(id, async (tx, person) => {
      if (person.emailVerified) return { error: "Their address is confirmed already." };
      await tx.update(user).set({ emailVerified: true }).where(eq(user.id, id));
      return { action: "user.verified" };
    })
  );
}

export async function suspendPerson(id: string, reason: string): Promise<Result> {
  const banReason = reason.trim().slice(0, 300);
  return errorOf(
    await changePerson(id, async (tx) => {
      await tx
        .update(user)
        .set({ banned: true, banReason: banReason || null, banExpires: null })
        .where(eq(user.id, id));
      await tx.delete(session).where(eq(session.userId, id));
      return { action: "user.suspended" };
    })
  );
}

export async function restorePerson(id: string): Promise<Result> {
  return errorOf(
    await changePerson(id, async (tx) => {
      await tx
        .update(user)
        .set({ banned: false, banReason: null, banExpires: null })
        .where(eq(user.id, id));
      return { action: "user.restored" };
    })
  );
}

export async function signOutEverywhere(id: string): Promise<Result> {
  return errorOf(
    await changePerson(id, async (tx) => {
      await tx.delete(session).where(eq(session.userId, id));
      await forgetTrustedDevices(id, tx);
      return { action: "user.signed_out" };
    })
  );
}

/** For someone who lost both their phone and their backup codes. */
export async function resetTwoStep(id: string): Promise<Result> {
  const result = await changePerson(id, async (tx, person) => {
    if (!person.twoFactorEnabled) return { error: "They don’t use two-step sign-in." };
    await tx.delete(twoFactor).where(eq(twoFactor.userId, id));
    await tx.update(user).set({ twoFactorEnabled: false }).where(eq(user.id, id));
    await tx.delete(session).where(eq(session.userId, id));
    await forgetTrustedDevices(id, tx);
    return { action: "user.two_step_reset" };
  });

  if ("person" in result) {
    const { person } = result;
    after(() => sendSecurityNotice(person, "twoStepReset"));
  }
  return errorOf(result);
}

/** Sends the confirmation email again. */
export async function sendConfirmationLink(id: string): Promise<Result> {
  await requireRole(["super_admin"]);
  const person = await db.query.user.findFirst({ where: eq(user.id, id) });
  if (!person) return { error: "This person no longer has an account." };
  if (person.emailVerified) return { error: "Their address is confirmed already." };

  try {
    await auth.api.sendVerificationEmail({
      body: { email: person.email, callbackURL: VERIFIED_PAGE },
    });
  } catch {
    return { error: "The email was not sent. Activity says why, under Problems." };
  }
}

/** Sends the same link as "Forgot it?" on the sign-in page. */
export async function sendPasswordLink(id: string): Promise<Result> {
  const me = await requireRole(["super_admin"]);
  const person = await db.query.user.findFirst({ where: eq(user.id, id) });
  if (!person) return { error: "This person no longer has an account." };

  await auth.api.requestPasswordReset({ body: { email: person.email, redirectTo: RESET_PAGE } });
  await logActivity({ action: "user.password_link", actor: me, target: person });
}
