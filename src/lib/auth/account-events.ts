import "server-only";
import type { BetterAuthPlugin } from "better-auth";
import { APIError, createAuthMiddleware, isAPIError } from "better-auth/api";
import { and, eq, ne } from "drizzle-orm";
import { after } from "next/server";
import { db } from "@/db";
import { session as sessionTable, user as userTable } from "@/db/schema";
import { logActivity } from "@/lib/activity";
import { describeDevice } from "@/lib/device";
import { sendSecurityNotice } from "@/lib/email";
import { isStaff } from "./roles";
import { forgetTrustedDevices } from "./two-step";

type Person = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  role?: string | null;
};

const WATCHED_PATHS = new Set([
  "/sign-in/email",
  "/two-factor/verify-totp",
  "/two-factor/verify-backup-code",
  "/two-factor/disable",
  "/two-factor/generate-backup-codes",
  "/change-password",
  "/update-user",
]);

const unsent = new Set<string>();

/**
 * Better Auth answers a sign-up as if all went well, even when its email failed.
 * This remembers the address, so that the hook below can tell the visitor.
 */
export function emailNotSent(address: string): APIError {
  unsent.add(address);
  return emailNotSentError();
}

function emailNotSentError(): APIError {
  return new APIError("SERVICE_UNAVAILABLE", { code: "EMAIL_NOT_SENT" });
}

/**
 * What happens around sign-ups, sign-ins and security changes: the activity log,
 * the "was this you?" emails, and signing out other devices. It must come after
 * the twoFactor plugin, which takes back the session of someone who still has to
 * enter a code.
 */
export const accountEvents = {
  id: "account-events",
  hooks: {
    before: [
      {
        matcher: ({ path }) => path === "/sign-up/email" || path === "/update-user",
        // The forms have the same limit, but a request can come without a form.
        handler: createAuthMiddleware(async (ctx) => {
          if (typeof ctx.body?.name !== "string") return;
          const name = ctx.body.name.replace(/\s+/g, " ").trim();
          if (!name || name.length > 80) throw new APIError("BAD_REQUEST", { code: "INVALID_NAME" });
          return { context: { body: { ...ctx.body, name } } };
        }),
      },
    ],
    after: [
      {
        matcher: ({ path }) => path === "/sign-up/email" || path === "/send-verification-email",
        handler: createAuthMiddleware(async (ctx) => {
          const address = String(ctx.body?.email).toLowerCase();
          if (unsent.delete(address)) throw emailNotSentError();
        }),
      },
      {
        matcher: (context) => WATCHED_PATHS.has(context.path ?? ""),
        handler: createAuthMiddleware(async (ctx) => {
          if (isAPIError(ctx.context.returned)) return;

          // Null when nobody was signed in yet, so this request is a sign-in.
          const current = ctx.context.session;
          const created = ctx.context.newSession;

          if (!current) {
            if (created) {
              const device = describeDevice(ctx.headers?.get("user-agent"));
              const becameSuperAdmin = await claimSuperAdmin(created.user);
              if (becameSuperAdmin) {
                // The answer to this request was made before the role was.
                (ctx.context.returned as { user: Person }).user.role = created.user.role;
              }
              await signedIn(created.user, device, ctx.path === "/two-factor/verify-backup-code");
            }
            return;
          }

          const person: Person = current.user;
          switch (ctx.path) {
            case "/two-factor/verify-totp":
              // The first correct code finishes the setup and starts a new session.
              if (created) await turnedOnTwoStep(person, created.session.token);
              break;
            case "/two-factor/disable":
              await forgetTrustedDevices(person.id);
              await logForStaff("account.two_step_off", person);
              after(() => sendSecurityNotice(person, "twoStepOff"));
              break;
            case "/two-factor/generate-backup-codes":
              await logForStaff("account.new_backup_codes", person);
              break;
            case "/change-password":
              await logForStaff("account.password_changed", person);
              after(() => sendSecurityNotice(person, "passwordChanged"));
              break;
            case "/update-user":
              // Readers see it on everything this person wrote, without any approval.
              if (ctx.body.name && ctx.body.name !== person.name) {
                await logForStaff("account.renamed", person, { to: ctx.body.name });
              }
              break;
          }
        }),
      },
    ],
  },
} satisfies BetterAuthPlugin;

async function signedIn(person: Person, device: string, withBackupCode: boolean) {
  await logForStaff(withBackupCode ? "account.backup_code" : "account.signed_in", person, {
    device,
  });
  if (withBackupCode) after(() => sendSecurityNotice(person, "backupCodeUsed"));
}

async function turnedOnTwoStep(person: Person, newToken: string) {
  // Anyone who got in with only the password is out again.
  await db
    .delete(sessionTable)
    .where(and(eq(sessionTable.userId, person.id), ne(sessionTable.token, newToken)));
  await logForStaff("account.two_step_on", person);
  after(() => sendSecurityNotice(person, "twoStepOn"));
}

/** Readers' sign-ins and settings are their own business. */
async function logForStaff(
  action: Parameters<typeof logActivity>[0]["action"],
  person: Person,
  detail?: Record<string, string>
) {
  if (isStaff(person)) await logActivity({ action, actor: person, detail });
}

/**
 * A new site has nobody who can hand out roles. The person whose confirmed address
 * is in SUPER_ADMIN_EMAIL gets the role when they sign in, as long as nobody has it.
 */
async function claimSuperAdmin(person: Person): Promise<boolean> {
  const owner = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  if (!owner || person.email !== owner) return false;

  const existing = await db.query.user.findFirst({
    where: eq(userTable.role, "super_admin"),
    columns: { id: true },
  });
  if (existing) return false;

  await db.update(userTable).set({ role: "super_admin" }).where(eq(userTable.id, person.id));
  person.role = "super_admin";
  await logActivity({ action: "user.first_super_admin", actor: person });
  return true;
}
