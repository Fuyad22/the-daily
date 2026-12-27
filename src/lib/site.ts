// Single source of truth for the publication's name. Two things don't follow it:
// the `alt` exports in the opengraph-image.tsx files, which Next reads statically
// and so need a literal string, and the drawn logo (components/site/logo.tsx).
export const SITE_NAME = "The Daily Akhbar";

// Public address, without a trailing slash. Server only: the variable isn't
// exposed to the browser.
export const SITE_URL = (process.env.BETTER_AUTH_URL || "http://localhost:3000").replace(/\/+$/, "");

// Dates are printed for readers in Bangladesh wherever the server runs. Most
// hosts run on UTC, which is still on yesterday's date until 6 a.m. in Dhaka.
export const SITE_TIME_ZONE = "Asia/Dhaka";
export const SITE_UTC_OFFSET = "+06:00";
