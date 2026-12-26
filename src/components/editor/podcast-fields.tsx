"use client";

import { useRef, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { PodcastStatus } from "@/db/schema/podcasts";
import { uploadImage } from "@/lib/media/actions";

/** Spread onto inputs that take a link. The server applies the same rule. */
export const httpsField = {
  type: "url",
  pattern: "https://.+",
  title: "A full link starting with https://",
  placeholder: "https://…",
} as const;

export function Field({
  id,
  label,
  hint,
  children,
}: {
  id: string;
  label: string;
  hint?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && (
        <p id={`${id}-hint`} className="text-[13px] text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

export function TextField({
  id,
  label,
  hint,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { id: string; label: string; hint?: ReactNode }) {
  return (
    <Field id={id} label={label} hint={hint}>
      <Input id={id} aria-describedby={hint ? `${id}-hint` : undefined} {...props} />
    </Field>
  );
}

export function CheckboxField({
  id,
  label,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="h-4 w-4 accent-accent"
      />
      <Label htmlFor={id} className="!text-[14.5px]">
        {label}
      </Label>
    </div>
  );
}

const MIN_COVER = 1400;
const MAX_COVER = 3000;

export function CoverField({
  id,
  label,
  hint,
  value,
  onChange,
  canUpload,
}: {
  id: string;
  label: string;
  hint: string;
  value: string;
  onChange: (url: string) => void;
  canUpload: boolean;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState<{ url: string; width: number; height: number } | null>(null);

  const size = loaded?.url === value ? loaded : null;
  const wrongSize =
    size && (size.width !== size.height || size.width < MIN_COVER || size.width > MAX_COVER);

  async function handleFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploading(true);
    setUploadError(null);
    const formData = new FormData();
    formData.set("file", file);
    const result = await uploadImage(formData);
    setUploading(false);

    if ("error" in result) setUploadError(result.error);
    else onChange(result.url);
  }

  return (
    <div className="flex items-start gap-4">
      <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden border border-line bg-black/[0.03] text-xs text-muted">
        {value.startsWith("https://") ? (
          // eslint-disable-next-line @next/next/no-img-element -- editor-pasted URL, see article-card.tsx
          <img
            src={value}
            alt="Cover preview"
            className="h-full w-full object-cover"
            onLoad={({ currentTarget }) =>
              setLoaded({
                url: value,
                width: currentTarget.naturalWidth,
                height: currentTarget.naturalHeight,
              })
            }
          />
        ) : (
          "No cover"
        )}
      </div>
      <div className="min-w-0 flex-1">
        <Field id={id} label={label} hint={hint}>
          <div className="flex gap-2">
            <Input
              id={id}
              aria-describedby={`${id}-hint`}
              value={value}
              onChange={(event) => onChange(event.target.value.trim())}
              {...httpsField}
            />
            {canUpload && (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png"
                  className="hidden"
                  onChange={handleFile}
                />
                <Button
                  type="button"
                  variant="secondary"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="shrink-0"
                >
                  {uploading ? "Uploading…" : "Upload"}
                </Button>
              </>
            )}
          </div>
        </Field>
        {wrongSize && (
          <p className="mt-1 text-[13px] text-premium">
            This image is {size.width} × {size.height} pixels. Apple Podcasts asks for a square one
            between {MIN_COVER} and {MAX_COVER}.
          </p>
        )}
        {uploadError && (
          <p role="alert" className="mt-1 text-[13px] text-danger">
            {uploadError}
          </p>
        )}
      </div>
    </div>
  );
}

export type FormMessage = { text: string; isError?: boolean };

/**
 * The save buttons. Saving comes first in the markup in both states, so
 * pressing Enter in a field saves and never publishes.
 */
export function FormActions({
  status,
  pending,
  message,
  onDelete,
}: {
  status: PodcastStatus;
  pending: boolean;
  message: FormMessage | null;
  onDelete?: () => void;
}) {
  const isPublished = status === "published";
  return (
    <div className="flex flex-col gap-3 border-t border-line pt-6">
      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="submit"
          value={status}
          variant={isPublished ? "primary" : "secondary"}
          disabled={pending}
        >
          {isPublished ? "Save changes" : "Save draft"}
        </Button>
        <Button
          type="submit"
          value={isPublished ? "draft" : "published"}
          variant={isPublished ? "secondary" : "primary"}
          disabled={pending}
        >
          {isPublished ? "Unpublish" : "Publish"}
        </Button>
        {onDelete && (
          <Button
            type="button"
            variant="ghost"
            disabled={pending}
            onClick={onDelete}
            className="ml-auto hover:text-danger"
          >
            Delete
          </Button>
        )}
      </div>
      <p
        role={message?.isError ? "alert" : "status"}
        className={message?.isError ? "text-sm text-danger" : "text-sm text-muted"}
      >
        {pending ? "Saving…" : message?.text}
      </p>
    </div>
  );
}

/** The status carried by the button that submitted the form. */
export function submittedStatus(event: React.FormEvent<HTMLFormElement>): PodcastStatus {
  const { submitter } = event.nativeEvent as SubmitEvent;
  return (submitter as HTMLButtonElement).value as PodcastStatus;
}
