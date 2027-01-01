import "@/db/load-env";

import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

// Brings the database up to date with the files in drizzle/. Vercel runs this
// before every production build (see vercel.json), so the new tables are there
// before the code that needs them.

// Any fixed number: it makes a second deployment wait for the first to finish.
const LOCK_ID = 7_214_365;

async function main() {
  if (process.env.VERCEL && process.env.VERCEL_ENV !== "production") {
    console.log("Not a production deployment: the database is left alone.");
    return;
  }

  const url = process.env.DIRECT_URL || process.env.DATABASE_URL;
  if (!url) throw new Error("DIRECT_URL or DATABASE_URL must be set.");

  const client = postgres(url, { max: 1, prepare: false, onnotice: () => {} });
  try {
    await client`select pg_advisory_lock(${LOCK_ID})`;
    await migrate(drizzle(client), { migrationsFolder: "drizzle" });
    console.log("The database is up to date.");
  } finally {
    // Closing the connection also releases the lock.
    await client.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
