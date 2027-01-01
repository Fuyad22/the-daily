export type AuthError = { code?: string; status?: number };

const MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "That email and password don’t match. Check both and try again.",
  INVALID_EMAIL: "That doesn’t look like an email address.",
  INVALID_NAME: "Use a name of 1 to 80 characters.",
  INVALID_PASSWORD: "That password isn’t right.",
  PASSWORD_TOO_SHORT: "Use at least 8 characters.",
  PASSWORD_TOO_LONG: "Use 128 characters or fewer.",
  BANNED_USER: "This account has been suspended.",
  INVALID_TOKEN: "This link no longer works. Ask for a new one.",
  EMAIL_NOT_SENT: "We couldn’t send the email just now. Try again in a few minutes.",
  INVALID_CODE: "That code isn’t right. The app shows a new one every 30 seconds.",
  INVALID_BACKUP_CODE: "That backup code isn’t right, or it has been used already.",
  INVALID_TWO_FACTOR_COOKIE: "This sign-in took too long. Start again.",
  TOO_MANY_ATTEMPTS_REQUEST_NEW_CODE: "Too many wrong codes. Sign in again to get another try.",
  ACCOUNT_TEMPORARILY_LOCKED: "Too many wrong codes. Wait 15 minutes, then try again.",
};

/** Better Auth's error codes in words a reader understands. */
export function authMessage({ code, status }: AuthError): string {
  if (code && code in MESSAGES) return MESSAGES[code];
  if (status === 429) return "Too many tries. Wait a little, then try again.";
  return "Something went wrong. Please try again.";
}
