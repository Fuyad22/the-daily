import "server-only";
import { desc, eq, inArray, or } from "drizzle-orm";
import { db } from "@/db";
import { activityLog } from "@/db/schema";
import { actionsIn, type ActivityAction, type ActivityGroup } from "./labels";

type Entry = {
  action: ActivityAction;
  /** Null when the site did it by itself. */
  actor: { id: string; name: string } | null;
  target?: { id: string; name: string };
  detail?: Record<string, string>;
};

/**
 * Adds a line to the activity log. Inside a transaction, pass it: the change and
 * its record then stand or fall together. Otherwise the thing has already
 * happened, so a failure here is reported and goes no further.
 */
export async function logActivity(entry: Entry, tx?: Pick<typeof db, "insert">): Promise<void> {
  const insert = (tx ?? db).insert(activityLog).values({
    action: entry.action,
    actorId: entry.actor?.id ?? null,
    actorName: entry.actor?.name ?? null,
    targetId: entry.target?.id ?? null,
    targetName: entry.target?.name ?? null,
    detail: entry.detail ?? null,
  });

  if (tx) {
    await insert;
    return;
  }
  await insert.catch((error) => console.error("Activity was not recorded:", entry.action, error));
}

const PAGE_SIZE = 50;

export type ActivityEntry = typeof activityLog.$inferSelect;

export async function listActivity({
  group,
  personId,
  page = 1,
}: {
  group?: ActivityGroup;
  /** Only what this person did or had done to them. */
  personId?: string;
  page?: number;
}): Promise<{ entries: ActivityEntry[]; hasMore: boolean }> {
  const rows = await db
    .select()
    .from(activityLog)
    .where(
      group
        ? inArray(activityLog.action, actionsIn(group))
        : personId
          ? or(eq(activityLog.actorId, personId), eq(activityLog.targetId, personId))
          : undefined
    )
    .orderBy(desc(activityLog.createdAt), desc(activityLog.id))
    .limit(PAGE_SIZE + 1)
    .offset((page - 1) * PAGE_SIZE);

  return { entries: rows.slice(0, PAGE_SIZE), hasMore: rows.length > PAGE_SIZE };
}
