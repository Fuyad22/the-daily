import { index, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth";

// Who did what, for the Activity page in Studio. Rows are only ever added.
// Names are copied in, so an entry still reads right after the person, article
// or comment it is about has changed or gone.
export const activityLog = pgTable(
  "activity_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // One of the keys of ACTIVITY in src/lib/activity/labels.ts.
    action: text("action").notNull(),
    // Null when the site did it by itself, such as an email that failed.
    actorId: text("actor_id").references(() => user.id, { onDelete: "set null" }),
    actorName: text("actor_name"),
    targetId: text("target_id"),
    targetName: text("target_name"),
    detail: jsonb("detail").$type<Record<string, string>>(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("activity_log_created_at_idx").on(table.createdAt),
    index("activity_log_actor_id_idx").on(table.actorId),
    index("activity_log_target_id_idx").on(table.targetId),
  ]
);
