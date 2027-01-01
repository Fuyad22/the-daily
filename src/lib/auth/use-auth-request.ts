"use client";

import { useState } from "react";
import { authMessage, type AuthError } from "./messages";

/**
 * Runs a request to the sign-in system for a form: whether it is under way, what
 * went wrong in plain words, and the outcome.
 */
export function useAuthRequest() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run<T>(
    request: () => Promise<{ data: T | null; error: AuthError | null }>
  ): Promise<{ data: T | null; code?: string }> {
    setPending(true);
    setError(null);
    try {
      const { data, error: failure } = await request();
      if (failure) setError(authMessage(failure));
      return { data, code: failure?.code };
    } catch {
      setError("We couldn’t reach the site. Check your connection and try again.");
      return { data: null };
    } finally {
      setPending(false);
    }
  }

  return { pending, error, setError, run };
}
