"use client";

import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/cn";
import { Input } from "./input";

/**
 * For the 6-digit code from an authenticator app. It sends its form as soon as the
 * sixth digit is in, and phones offer the number pad.
 */
export function CodeInput({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <Input
      inputMode="numeric"
      autoComplete="one-time-code"
      pattern="[0-9]{6}"
      title="6 digits"
      maxLength={6}
      required
      onInput={(event) => {
        const input = event.currentTarget;
        input.value = input.value.replace(/\D/g, "");
        if (input.value.length === 6) input.form?.requestSubmit();
      }}
      // An app copies the code as "123 456": too long for the field, unless the
      // space goes first.
      onPaste={(event) => {
        event.preventDefault();
        const input = event.currentTarget;
        input.value = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
        if (input.value.length === 6) input.form?.requestSubmit();
      }}
      className={cn("py-3! text-center text-2xl! tabular-nums tracking-[0.35em]", className)}
      {...props}
    />
  );
}
