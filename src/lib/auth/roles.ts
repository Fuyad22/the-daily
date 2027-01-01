// Pure role vocabulary: no "server-only" or next/headers imports, so client
// components can import it without pulling the session and database code of
// @/lib/auth/dal into the browser.

export type Role = "reader" | "sub_admin" | "super_admin";

export const ROLES: Role[] = ["reader", "sub_admin", "super_admin"];

const ROLE_LABELS: Record<Role, string> = {
  reader: "Reader",
  sub_admin: "Sub Admin",
  super_admin: "Super Admin",
};

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  reader: "Reads and comments. Cannot open Studio.",
  sub_admin:
    "Writes articles and podcasts, and approves readers’ comments. Nothing they write is published until a Super Admin approves it.",
  super_admin: "Approves and publishes, edits everything, and decides who has which role.",
};

/** Everyone who can open Studio. */
export const STAFF_ROLES: Role[] = ["sub_admin", "super_admin"];

/** Whether someone can put things in front of readers, and change what is already there. */
export function canPublish(role: Role): boolean {
  return role === "super_admin";
}

/** Takes any user object: Better Auth's own type leaves out the fields plugins add. */
export function roleOf(user: object | null | undefined): Role {
  const role = (user as { role?: Role } | null | undefined)?.role;
  return role && ROLES.includes(role) ? role : "reader";
}

export function roleLabel(role: Role): string {
  return ROLE_LABELS[role];
}

export function isStaff(user: object | null | undefined): boolean {
  return roleOf(user) !== "reader";
}
