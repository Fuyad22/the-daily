import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "@/lib/auth";
import { canPublish, isStaff, roleLabel, roleOf, STAFF_ROLES, type Role } from "./roles";

export { canPublish, isStaff, roleLabel, roleOf, STAFF_ROLES };
export type { Role };

export const getCurrentSession = cache(async () => {
  return auth.api.getSession({ headers: await headers() });
});

export const getCurrentUser = cache(async () => {
  const session = await getCurrentSession();
  return session?.user ?? null;
});

/**
 * The real authorization boundary — call this at the top of every studio page
 * AND independently inside every mutating Server Action. A Proxy matcher does
 * not protect Server Actions on the same path, so page-level checks alone are
 * not enough.
 *
 * It also requires two-step sign-in, so a stolen password alone never opens the
 * Studio.
 */
export async function requireRole(roles: Role[]) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/studio");

  const role = roleOf(user);
  if (!roles.includes(role)) redirect(isStaff(user) ? "/studio" : "/");
  if (!user.twoFactorEnabled) redirect("/account/security/two-step");

  return { ...user, role };
}
