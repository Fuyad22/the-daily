import "@/db/load-env";

import { and, eq, like } from "drizzle-orm";
import { db } from "@/db/standalone";
import { session, twoFactor, user, verification } from "@/db/schema";

// For the last Super Admin, who lost both the phone and the backup codes: nobody
// is left to reset it from Studio. Everyone else asks a Super Admin.

const email = process.argv[2]?.toLowerCase();

if (!email) {
  console.error("Usage: npm run reset-2fa -- <email>");
  process.exit(1);
}

async function main() {
  const person = await db.query.user.findFirst({ where: eq(user.email, email) });
  if (!person) {
    console.error(`No user found with email ${email}.`);
    process.exit(1);
  }

  await db.transaction(async (tx) => {
    await tx.delete(twoFactor).where(eq(twoFactor.userId, person.id));
    await tx.update(user).set({ twoFactorEnabled: false }).where(eq(user.id, person.id));
    await tx.delete(session).where(eq(session.userId, person.id));
    await tx
      .delete(verification)
      .where(
        and(eq(verification.value, person.id), like(verification.identifier, "trust-device-%"))
      );
  });

  console.log(
    `Two-step sign-in is off for ${person.email}, and they are signed out everywhere. ` +
      "They can sign in with their password and set it up again."
  );
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
