"use client";

import { useState, useTransition, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/cn";
import type { PostStatus } from "@/lib/publishing/rules";

type Result = { error: string } | void;
type Save = (status: PostStatus, note?: string) => Promise<Result>;

/**
 * What the forms for articles, shows and episodes have in common. The button that
 * submits the form carries the status to save the post with.
 */
export function usePostForm(status: PostStatus, save: Save) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ text: string; isError?: boolean } | null>(null);

  async function saveAs(next: PostStatus, note?: string): Promise<Result> {
    setMessage(null);
    const result = await save(next, note);
    if (result) return result;
    setMessage({ text: doneText(status, next) });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { submitter } = event.nativeEvent as SubmitEvent;
    const next = (submitter as HTMLButtonElement).value as PostStatus;
    startTransition(async () => {
      try {
        const result = await saveAs(next);
        if (result) setMessage({ text: result.error, isError: true });
      } catch {
        // Uncaught, this would put the error page in place of the form, and the
        // writer's text would be gone.
        setMessage({
          text: "This isn’t saved yet. Check your connection and try again.",
          isError: true,
        });
      }
    });
  }

  return {
    handleSubmit,
    actions: {
      status,
      pending,
      message,
      onSendBack: (note: string) => saveAs("draft", note),
    },
  };
}

function doneText(from: PostStatus, to: PostStatus): string {
  if (from === to) return "Saved.";
  if (to === "published") return "Published.";
  if (to === "archived") return "Archived.";
  return from === "in_review" ? "Sent back." : "Moved to drafts.";
}

type Choice = { to: PostStatus; label: string; isMain?: boolean };

/** Where a post can go from here, next to the button that only saves it. */
function choicesFor(status: PostStatus, canPublish: boolean, canArchive: boolean): Choice[] {
  if (!canPublish) return [{ to: "in_review", label: "Send for approval", isMain: true }];

  switch (status) {
    case "in_review":
      return [{ to: "published", label: "Approve and publish", isMain: true }];
    case "published": {
      const unpublish: Choice = { to: "draft", label: "Unpublish" };
      return canArchive ? [unpublish, { to: "archived", label: "Archive" }] : [unpublish];
    }
    case "archived":
      return [
        { to: "draft", label: "Move to drafts" },
        { to: "published", label: "Publish again", isMain: true },
      ];
    default:
      return [{ to: "published", label: "Publish", isMain: true }];
  }
}

/**
 * The buttons of a post's form, always in reach at the bottom of the window. They
 * stand outside the form, because the questions they ask are forms themselves.
 *
 * Saving comes first in the markup, so pressing Enter in a field saves and never
 * publishes.
 */
export function PostActions({
  formId,
  status,
  canPublish,
  canArchive = false,
  pending,
  message,
  onSendBack,
  deletion,
}: {
  formId: string;
  status: PostStatus;
  canPublish: boolean;
  canArchive?: boolean;
  pending: boolean;
  message: { text: string; isError?: boolean } | null;
  onSendBack: (note: string) => Promise<Result>;
  /** Left out for someone who may not delete this post. */
  deletion?: { title: string; text: ReactNode; onConfirm: () => Promise<Result> };
}) {
  return (
    <div className="sticky bottom-0 z-10 -mx-5 flex flex-col gap-3 border-t border-line bg-paper px-5 py-3.5 sm:-mx-8 sm:px-8">
      <p
        role={message?.isError ? "alert" : "status"}
        className={cn("text-sm empty:hidden", message?.isError ? "text-danger" : "text-muted")}
      >
        {pending ? "Saving…" : message?.text}
      </p>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-3 sm:gap-x-3">
        <Button
          type="submit"
          form={formId}
          value={status}
          variant={status === "published" ? "primary" : "secondary"}
          disabled={pending}
        >
          {status === "draft" ? "Save draft" : "Save changes"}
        </Button>
        {canPublish && status === "in_review" && (
          <ConfirmButton
            label="Send back"
            title="Send it back?"
            confirmLabel="Send back"
            disabled={pending}
            onConfirm={(form) => onSendBack(String(form.get("note")))}
          >
            <Field
              label="What should change?"
              htmlFor={`${formId}-note`}
              hint="They see your note above their draft, and can send it again."
            >
              <Textarea id={`${formId}-note`} name="note" rows={4} maxLength={500} required />
            </Field>
          </ConfirmButton>
        )}
        {choicesFor(status, canPublish, canArchive).map(({ to, label, isMain }) => (
          <Button
            key={to}
            type="submit"
            form={formId}
            value={to}
            variant={isMain ? "primary" : "secondary"}
            disabled={pending}
          >
            {label}
          </Button>
        ))}
        {deletion && (
          <div className="ml-auto">
            <ConfirmButton
              label="Delete"
              title={deletion.title}
              confirmLabel="Delete"
              variant="ghost"
              danger
              disabled={pending}
              onConfirm={deletion.onConfirm}
            >
              <p>{deletion.text}</p>
            </ConfirmButton>
          </div>
        )}
      </div>
    </div>
  );
}
