import type { CommentStatus } from "@/db/schema/comments";
import type { PostStatus } from "@/lib/publishing/rules";

const POST_STATUS_CONFIG: Record<PostStatus | "sent_back", { label: string; className: string }> = {
  draft: { label: "Draft", className: "bg-black/[0.06] text-[#55545A]" },
  sent_back: { label: "Sent back", className: "bg-danger/10 text-danger" },
  in_review: { label: "Waiting for approval", className: "bg-premium-bg text-premium" },
  scheduled: { label: "Scheduled", className: "bg-black/[0.06] text-[#55545A]" },
  published: { label: "Published", className: "bg-[#e8f0ea] text-[#3f6b4a]" },
  archived: { label: "Archived", className: "bg-black/[0.06] text-muted" },
};

const COMMENT_STATUS_CONFIG: Record<CommentStatus, { label: string; className: string }> = {
  pending: { label: "Pending", className: "bg-premium-bg text-premium" },
  approved: { label: "Approved", className: "bg-[#e8f0ea] text-[#3f6b4a]" },
  rejected: { label: "Rejected", className: "bg-black/[0.06] text-muted" },
  spam: { label: "Spam", className: "bg-danger/10 text-danger" },
};

function Pill({ label, className }: { label: string; className: string }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-3 py-1 text-[12.5px] font-semibold ${className}`}
    >
      {label}
    </span>
  );
}

/** The status of an article, a show or an episode. */
export function PostStatusPill({
  post: { status, reviewNote, publishedAt },
}: {
  post: { status: PostStatus; reviewNote: string | null; publishedAt?: Date | null };
}) {
  const isSentBack = status === "draft" && reviewNote !== null;
  // An episode can be published with a release date that is still to come.
  const isScheduled = status === "published" && publishedAt && publishedAt > new Date();
  return (
    <Pill {...POST_STATUS_CONFIG[isSentBack ? "sent_back" : isScheduled ? "scheduled" : status]} />
  );
}

export function CommentStatusPill({ status }: { status: CommentStatus }) {
  return <Pill {...COMMENT_STATUS_CONFIG[status]} />;
}
