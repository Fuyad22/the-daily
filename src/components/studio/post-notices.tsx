import { TakeBackButton } from "@/components/editor/take-back-button";
import { Notice } from "@/components/ui/notice";
import type { Post, PostStatus } from "@/lib/publishing/rules";

/** What a Super Admin asked for when they sent the post back, for both sides to see. */
export function ReviewNote({ status, note }: { status: PostStatus; note: string | null }) {
  if (!note) return null;
  return (
    <Notice tone="warning" className="max-w-3xl">
      <p className="font-semibold">
        {status === "in_review" ? "This was sent back before, with this note" : "Sent back for a change"}
      </p>
      <p className="mt-1 whitespace-pre-line break-words">{note}</p>
    </Notice>
  );
}

/** Instead of the form, for a Sub Admin who can't change the post right now. */
export function LockedNotice({
  post,
  onTakeBack,
}: {
  post: Post;
  /** The Server Action that makes it a draft again. */
  onTakeBack: () => Promise<object>;
}) {
  if (post.status === "in_review" && post.isMine) {
    return (
      <Notice className="flex max-w-3xl flex-col gap-3">
        <p>
          A Super Admin will read this and decide. If you want to change something first, take it
          back. You can send it again when you’re ready.
        </p>
        <TakeBackButton onTakeBack={onTakeBack} />
      </Notice>
    );
  }
  return <Notice className="max-w-3xl">{reasonFor(post)}</Notice>;
}

function reasonFor({ status, isMine }: Post): string {
  if (status === "published") return "This is published, so only a Super Admin can change it.";
  if (status === "archived") return "This was taken off the site. Only a Super Admin can change it.";
  if (isMine) return "Only a Super Admin can change this.";
  return "Someone else is working on this. Only they or a Super Admin can change it.";
}
