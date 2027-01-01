"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { Input } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import type { ActionResult } from "@/lib/articles/actions";

/** The categories or the tags: a field to add one, and the list to delete from. */
export function NameList({
  items,
  addLabel,
  onAdd,
  onDelete,
  deleteNote,
}: {
  items: { id: string; name: string }[];
  addLabel: string;
  onAdd: (input: { name: string }) => Promise<ActionResult>;
  /** Leave out for people who may not delete. */
  onDelete?: (id: string) => Promise<ActionResult>;
  /** What deleting one means. */
  deleteNote: string;
}) {
  const [pending, startTransition] = useTransition();
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);

  function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      try {
        const result = await onAdd({ name });
        if ("error" in result) setError(result.error);
        else setName("");
      } catch {
        setError("That didn’t work. Check your connection and try again.");
      }
    });
  }

  return (
    <div className="flex max-w-xl flex-col gap-5">
      <form onSubmit={handleAdd} className="flex gap-2">
        <Input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder={addLabel}
          aria-label={addLabel}
          maxLength={80}
          required
        />
        <Button type="submit" disabled={pending || !name.trim()}>
          Add
        </Button>
      </form>
      {error && <Notice tone="error">{error}</Notice>}
      <ul className="border-t border-line">
        {items.map((item) => (
          <li
            key={item.id}
            className="flex min-h-14 items-center justify-between gap-4 border-b border-line py-2 text-[15px] font-medium text-ink"
          >
            {item.name}
            {onDelete && (
              <ConfirmButton
                label="Delete"
                title={`Delete ${item.name}?`}
                confirmLabel="Delete"
                danger
                onConfirm={async () => {
                  const result = await onDelete(item.id);
                  if ("error" in result) return result;
                }}
              >
                <p>{deleteNote}</p>
              </ConfirmButton>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
