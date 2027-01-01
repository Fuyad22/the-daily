"use client";

import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { Button } from "./button";
import { Notice } from "./notice";

/**
 * A button that asks before it does something with consequences. The question can
 * hold form fields, such as a password: `onConfirm` gets their values. It returns
 * what went wrong, which keeps the question open, or nothing.
 */
export function ConfirmButton({
  label,
  title,
  confirmLabel,
  danger = false,
  variant = "secondary",
  disabled,
  onConfirm,
  children,
}: {
  label: string;
  title: string;
  confirmLabel: string;
  danger?: boolean;
  variant?: "secondary" | "ghost";
  disabled?: boolean;
  onConfirm: (form: FormData) => Promise<{ error: string } | void>;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setPending(true);
    setError(null);
    try {
      const result = await onConfirm(new FormData(form));
      if (result?.error) {
        setError(result.error);
      } else {
        form.reset();
        dialog.current?.close();
      }
    } catch {
      setError("That didn’t work. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        variant={variant}
        disabled={disabled}
        onClick={() => {
          setError(null);
          dialog.current?.showModal();
        }}
      >
        {label}
      </Button>
      <dialog
        ref={dialog}
        // Esc closes a dialog by itself; not while the change is under way.
        onCancel={(event) => pending && event.preventDefault()}
        className="m-auto w-[min(27rem,calc(100vw-2.5rem))] rounded-xl bg-paper p-6 text-ink shadow-2xl backdrop:bg-black/45"
      >
        <form onSubmit={handleSubmit}>
          <h2 className="font-display text-lg font-semibold">{title}</h2>
          <div className="mt-2 flex flex-col gap-4 text-[14.5px] leading-relaxed text-ink/80">
            {children}
          </div>
          {error && (
            <Notice tone="error" className="mt-4">
              {error}
            </Notice>
          )}
          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <Button
              type="button"
              variant="secondary"
              disabled={pending}
              onClick={() => dialog.current?.close()}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={pending} className={danger ? "bg-danger!" : undefined}>
              {pending ? "One moment…" : confirmLabel}
            </Button>
          </div>
        </form>
      </dialog>
    </>
  );
}
