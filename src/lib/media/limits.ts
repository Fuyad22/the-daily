/** Vercel refuses requests over 4.5 MB, so next.config.ts allows just under that. */
export const MAX_PHOTO_SIZE = 4 * 1024 * 1024;

/** What the site stores. Anything else that a browser can open is saved as a JPEG first. */
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

export const PHOTO_TOO_LARGE = "This file is too large. Choose one under 4 MB.";
