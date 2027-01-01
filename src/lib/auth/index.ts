import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { admin, twoFactor } from "better-auth/plugins";
import { createAccessControl } from "better-auth/plugins/access";
import { adminAc, defaultStatements, userAc } from "better-auth/plugins/admin/access";
import { eq } from "drizzle-orm";
import { after } from "next/server";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { logActivity } from "@/lib/activity";
import {
  sendAccountExistsEmail,
  sendPasswordResetEmail,
  sendSecurityNotice,
  sendVerificationEmail,
} from "@/lib/email";
import { isRateLimited, LONGEST_WINDOW } from "@/lib/rate-limit";
import { SITE_NAME } from "@/lib/site";
import { accountEvents, emailNotSent } from "./account-events";
import { isStaff } from "./roles";
import { forgetTrustedDevices, newBackupCodes } from "./two-step";

// Better Auth's admin plugin only recognizes role names listed in `roles`, so
// "super_admin" needs its own entry here — reusing admin's built-in
// permission set — or adminRoles below fails validation at startup.
const ac = createAccessControl(defaultStatements);
const adminPlugin = admin({
  defaultRole: "reader",
  ac,
  roles: { super_admin: ac.newRole(adminAc.statements), user: userAc },
  adminRoles: ["super_admin"],
  bannedUserMessage: "This account has been suspended.",
});

export const auth = betterAuth({
  appName: SITE_NAME,
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema,
  }),
  // The Studio changes people's accounts through src/lib/users/actions.ts, which
  // asks for two-step sign-in and writes to the activity log. These addresses
  // would do the same without either, so they don't answer.
  disabledPaths: [
    ...Object.values(adminPlugin.endpoints).map((endpoint) => endpoint.path),
    "/two-factor/get-totp-uri",
    "/two-factor/send-otp",
    "/two-factor/verify-otp",
  ],
  // Counted per visitor address. Better Auth has limits of its own for signing in
  // and for codes, and only applies any of this in production.
  rateLimit: {
    storage: "database",
    customRules: {
      // Each of these sends an email, and the email plan has a daily limit.
      "/sign-up/email": { window: LONGEST_WINDOW, max: 10 },
      "/send-verification-email": { window: LONGEST_WINDOW, max: 6 },
      "/request-password-reset": { window: LONGEST_WINDOW, max: 6 },
    },
  },
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      if (await isRateLimited(`password-email:${user.email}`, 4, LONGEST_WINDOW)) return;
      // Sent once the visitor has their answer. Waiting for it would show which
      // addresses have an account.
      after(() => sendPasswordResetEmail(user, url));
    },
    onPasswordReset: async ({ user }) => {
      // The link went to their inbox, which also proves that the address is theirs.
      if (!user.emailVerified) {
        await db
          .update(schema.user)
          .set({ emailVerified: true })
          .where(eq(schema.user.id, user.id));
      }
      await forgetTrustedDevices(user.id);
      if (isStaff(user)) await logActivity({ action: "account.password_reset", actor: user });
      after(() => sendSecurityNotice(user, "passwordChanged"));
    },
    onExistingUserSignUp: async ({ user }) => {
      if (await isRateLimited(`exists-email:${user.email}`, 2, LONGEST_WINDOW)) return;
      const { error } = await sendAccountExistsEmail(user);
      if (error) throw emailNotSent(user.email);
    },
  },
  emailVerification: {
    expiresIn: 60 * 60 * 24,
    sendOnSignUp: true,
    sendVerificationEmail: async ({ user, url }) => {
      const { error } = await sendVerificationEmail(user, url);
      if (error) throw emailNotSent(user.email);
    },
  },
  plugins: [
    adminPlugin,
    twoFactor({
      issuer: SITE_NAME,
      backupCodeOptions: { customBackupCodesGenerate: newBackupCodes },
    }),
    accountEvents,
    // Must stay last: sets Better Auth's own cookies from within a Server Action.
    nextCookies(),
  ],
});
