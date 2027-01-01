"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import type { CommentStatus } from "@/db/schema/comments";
import { moderateComment } from "@/lib/comments/actions";
import { formatDateTime } from "@/lib/format";

type Comment = {
  id: string;
  body: string;
  status: CommentStatus;
  createdAt: Date;
  author: { name: string };
  article: { title: string; slug: string };
};

const DECISIONS = [
  { status: "approved", label: "Approve" },
  { status: "rejected", label: "Reject" },
  { status: "spam", label: "Mark as spam" },
] as const;

export function CommentItem({ comment }: { comment: Comment }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleDecision(status: CommentStatus) {
    setError(null);
    startTransition(async () => {
      try {
        // The comment then leaves this list, because the action refreshes the page.
        const result = await moderateComment(comment.id, status);
        if ("error" in result) setError(result.error);
      } catch {
        setError("That didn’t work. Check your connection and try again.");
      }
    });
  }

  return (
    <li className="border-b border-line py-5">
      <p className="text-[13.5px] text-muted">
        <strong className="font-semibold text-ink">{comment.author.name}</strong> on{" "}
        <Link
          href={`/articles/${comment.article.slug}`}
          className="text-accent hover:underline"
        >
          {comment.article.title}
        </Link>
        , {formatDateTime(comment.createdAt)}
      </p>
      <p className="mt-2 whitespace-pre-line break-words text-[15.5px] leading-relaxed text-ink">
        {comment.body}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {DECISIONS.filter(({ status }) => status !== comment.status).map(({ status, label }) => (
          <Button
            key={status}
            type="button"
            variant={status === "approved" ? "primary" : "secondary"}
            disabled={pending}
            onClick={() => handleDecision(status)}
          >
            {label}
          </Button>
        ))}
      </div>
      {error && (
        <Notice tone="error" className="mt-3">
          {error}
        </Notice>
      )}
    </li>
  );
}
