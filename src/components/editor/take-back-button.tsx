"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";

/** For a writer who wants to change something that is waiting for approval. */
export function TakeBackButton({ onTakeBack }: { onTakeBack: () => Promise<object> }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleClick() {
    setError(null);
    startTransition(async () => {
      try {
        const result = (await onTakeBack()) as { error?: string };
        if (result.error) setError(result.error);
      } catch {
        setError("That didn’t work. Check your connection and try again.");
      }
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <Button type="button" variant="secondary" disabled={pending} onClick={handleClick}>
        {pending ? "One moment…" : "Take it back"}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
