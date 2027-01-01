"use client";

import { Button } from "@/components/ui/button";

export default function StudioError({ retry }: { retry: () => void }) {
  return (
    <div className="flex max-w-lg flex-col items-start gap-4">
      <h1 className="font-display text-2xl font-semibold text-ink">This page didn’t load</h1>
      <p className="text-[15px] leading-relaxed text-muted">
        The site or its database didn’t answer. Try again in a moment.
      </p>
      <Button type="button" onClick={() => retry()}>
        Try again
      </Button>
    </div>
  );
}
