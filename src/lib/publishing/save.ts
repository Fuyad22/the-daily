import "server-only";
import { and, eq, inArray, ne, sql } from "drizzle-orm";
import { after } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { articleStatusEnum, user as userTable } from "@/db/schema";
import { logActivity } from "@/lib/activity";
import type { ActivityAction } from "@/lib/activity/labels";
import { canPublish, type Role } from "@/lib/auth/roles";
import { emailReach, sendApprovalRequestEmail, sendDecisionEmail } from "@/lib/email";
import { isRateLimited, LONGEST_WINDOW } from "@/lib/rate-limit";
import { canSaveAs, NEW_POST, type Post, type PostStatus } from "./rules";

// What saving an article, a show and an episode have in common.

export const saveOptionsSchema = z.object({
  /** Where the post goes. Someone who only saves passes the status it has. */
  status: z.enum(articleStatusEnum.enumValues),
  /** The last change the form knows of. Left out for a new post. */
  openedAt: z.date().optional(),
  /** What should change, when a Super Admin sends a post back. */
  note: z.string().trim().max(500).optional(),
});
export type SaveOptions = z.infer<typeof saveOptionsSchema>;

type Actor = { id: string; name: string; role: Role };
type ExistingPost = Post & { updatedAt: Date; reviewNote: string | null };

/** A writer who takes a post back moves it the same way, but that needs no note. */
function isSendingBack(role: Role, post: Post | undefined, next: PostStatus): boolean {
  return canPublish(role) && post?.status === "in_review" && next === "draft";
}

/**
 * Why a post can't be saved like this, in words for whoever tried, or null when it
 * can. The row has to be locked by now. `post` is undefined for a new one.
 */
export function refusal(
  role: Role,
  post: ExistingPost | undefined,
  { status, openedAt, note }: SaveOptions
): string | null {
  const { status: current, isMine } = post ?? NEW_POST;

  if (!canSaveAs(role, { status: current, isMine }, status)) {
    if (canPublish(role)) return "You don’t need approval. Publish it, or save it as a draft.";
    if (!isMine) return "Only whoever started it, or a Super Admin, can change it.";
    if (current === "draft") return "Only a Super Admin can publish. Send it for approval instead.";
    if (current === "in_review") return "It is waiting for approval. Take it back to change it.";
    return "Only a Super Admin can change it now.";
  }
  // What a Super Admin approves has to be what they read.
  if (post && post.updatedAt.getTime() !== openedAt?.getTime()) {
    return "Someone changed this after you opened it. Copy what you want to keep, then reload the page.";
  }
  if (isSendingBack(role, post, status) && !note) {
    return "Write what should change, so that they know what to do.";
  }
  return null;
}

/** The note stays with the post until it is published, so both sides can look back at it. */
export function nextReviewNote(
  role: Role,
  post: ExistingPost | undefined,
  { status, note }: SaveOptions
): string | null {
  if (status === "published") return null;
  return (isSendingBack(role, post, status) ? note : post?.reviewNote) ?? null;
}

type Save = {
  kind: "article" | "show" | "episode";
  id: string;
  title: string;
  /** Null for a new post. */
  from: PostStatus | null;
  to: PostStatus;
  note?: string;
};

/** Saving a draft once more isn't worth a line in the activity log. */
function actionOf(role: Role, { from, to }: Save): ActivityAction | null {
  if (from === to) return to === "published" ? "post.edited_live" : null;
  if (to === "in_review") return "post.sent";
  if (to === "published") return from === "in_review" ? "post.approved" : "post.published";
  if (to === "archived") return "post.archived";
  if (from === null) return "post.started";
  if (from === "in_review") return canPublish(role) ? "post.sent_back" : "post.taken_back";
  return from === "published" ? "post.unpublished" : "post.restored";
}

export async function logSave(actor: Actor, save: Save, tx: Pick<typeof db, "insert">) {
  const action = actionOf(actor.role, save);
  if (!action) return;
  await logActivity(
    {
      action,
      actor,
      target: { id: save.id, name: save.title },
      detail: { kind: save.kind, ...(save.note && { note: save.note }) },
    },
    tx
  );
}

/**
 * Emails whoever has to decide, and later the writer. Not while Resend delivers only
 * to the owner of its account: most of these would fail, and the dashboard shows the
 * same things.
 */
export function announceSave(actor: Actor, save: Save & { path: string; writerIds: string[] }) {
  if (emailReach() !== "everyone" || save.from === save.to) return;

  if (save.to === "in_review") {
    after(async () => {
      // Someone who sends, takes back and sends again shouldn't fill an inbox.
      if (await isRateLimited(`approval-email:${save.id}`, 2, LONGEST_WINDOW)) return;
      const approvers = await recipients(actor, eq(userTable.role, "super_admin"));
      await Promise.all(approvers.map((to) => sendApprovalRequestEmail(to, actor.name, save)));
    });
  } else if (save.from === "in_review" && canPublish(actor.role) && save.to !== "archived") {
    after(async () => {
      const writers = await recipients(actor, inArray(userTable.id, save.writerIds));
      await Promise.all(writers.map((to) => sendDecisionEmail(to, save)));
    });
  }
}

function recipients(actor: Actor, who: ReturnType<typeof eq>) {
  return db.query.user.findMany({
    where: and(who, ne(userTable.id, actor.id), sql`${userTable.banned} is not true`),
    columns: { name: true, email: true, emailVerified: true },
  });
}
