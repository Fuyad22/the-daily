import type { ArticleStatus } from "@/db/schema/articles";
import { canPublish, type Role } from "@/lib/auth/roles";

// Only a Super Admin puts something in front of readers, or changes what they
// already see. A Sub Admin works on their own drafts and sends them for approval.
// Articles, shows and episodes all follow these rules. The Server Actions enforce
// them; the pages use them to show only the buttons that will work.

export type PostStatus = ArticleStatus;
export type Post = { status: PostStatus; isMine: boolean };

/** What a post is before it is saved for the first time. */
export const NEW_POST: Post = { status: "draft", isMine: true };

/** Whether someone may save a post and leave it in `next`. */
export function canSaveAs(role: Role, post: Post, next: PostStatus): boolean {
  if (canPublish(role)) return next !== "in_review" || post.status === "in_review";
  if (!post.isMine) return false;
  // What waits for approval stays exactly as it was sent, until it is taken back.
  if (post.status === "in_review") return next === "draft";
  return post.status === "draft" && (next === "draft" || next === "in_review");
}

export function canEdit(role: Role, post: Post): boolean {
  return canSaveAs(role, post, post.status);
}

/** What readers have seen once is only for a Super Admin to delete. */
export function canDelete(role: Role, post: Post & { wasPublic: boolean }): boolean {
  return canPublish(role) || (post.isMine && post.status === "draft" && !post.wasPublic);
}
