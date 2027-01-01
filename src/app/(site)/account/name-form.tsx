"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { authClient } from "@/lib/auth/client";
import { useAuthRequest } from "@/lib/auth/use-auth-request";

export function NameForm({ name }: { name: string }) {
  const router = useRouter();
  const { pending, error, run } = useAuthRequest();
  const [saved, setSaved] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = String(new FormData(event.currentTarget).get("name")).trim();
    setSaved(false);
    const { data } = await run(() => authClient.updateUser({ name: next }));
    if (data) {
      setSaved(true);
      router.refresh();
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full flex-col gap-3">
      <div className="flex gap-3">
        <Input
          name="name"
          aria-label="Name"
          defaultValue={name}
          autoComplete="name"
          maxLength={80}
          pattern=".*\S.*"
          title="Your name"
          required
          onChange={() => setSaved(false)}
        />
        <Button type="submit" variant="secondary" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </Button>
      </div>
      <p className="text-[13px] text-muted" aria-live="polite">
        {saved ? "Saved." : "Shown beside your comments and articles."}
      </p>
      {error && <Notice tone="error">{error}</Notice>}
    </form>
  );
}
