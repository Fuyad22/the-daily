/** Vercel refuses requests over 4.5 MB, so next.config.ts allows just under that. */
export const MAX_PHOTO_SIZE = 4 * 1024 * 1024;

export const PHOTO_TOO_LARGE = "The photo is too large. Choose one under 4 MB.";
