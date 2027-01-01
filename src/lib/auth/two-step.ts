import "server-only";
import { randomInt } from "node:crypto";
import { and, eq, like } from "drizzle-orm";
import { db } from "@/db";
import { verification } from "@/db/schema";

// People copy these from a screen to paper and back, so the characters that look
// alike are missing: i, l and 1, o and 0.
const CODE_CHARACTERS = "abcdefghjkmnpqrstuvwxyz23456789";

/** Ten codes like "k7mqx-3vrtp". Each opens the account once, without the phone. */
export function newBackupCodes(): string[] {
  const half = () =>
    Array.from({ length: 5 }, () => CODE_CHARACTERS[randomInt(CODE_CHARACTERS.length)]).join("");
  return Array.from({ length: 10 }, () => `${half()}-${half()}`);
}

/**
 * Makes every browser ask for a code again, including the ones where someone
 * ticked "Don't ask again on this device". Better Auth keeps one row for each.
 */
export async function forgetTrustedDevices(
  userId: string,
  tx: Pick<typeof db, "delete"> = db
): Promise<void> {
  await tx
    .delete(verification)
    .where(and(eq(verification.value, userId), like(verification.identifier, "trust-device-%")));
}
