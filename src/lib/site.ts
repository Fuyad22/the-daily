// Single source of truth for the publication's name. The one exception is the
// `alt` export in articles/[slug]/opengraph-image.tsx, which Next reads
// statically and so needs a literal string.
export const SITE_NAME = "The Daily Akhber";

// Public address, without a trailing slash. Server only: the variable isn't
// exposed to the browser.
export const SITE_URL = (process.env.BETTER_AUTH_URL || "http://localhost:3000").replace(/\/+$/, "");

// Dates are printed for readers in Bangladesh wherever the server runs. Most
// hosts run on UTC, which is still on yesterday's date until 6 a.m. in Dhaka.
export const SITE_TIME_ZONE = "Asia/Dhaka";
export const SITE_UTC_OFFSET = "+06:00";
