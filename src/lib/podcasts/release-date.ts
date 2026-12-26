import { SITE_TIME_ZONE, SITE_UTC_OFFSET } from "@/lib/site";

// A datetime-local field has no time zone of its own. Release times are typed
// and shown in Bangladesh time, whatever the editor's computer is set to.

export function toDateTimeField(date: Date | null | undefined): string {
  if (!date) return "";
  return date
    .toLocaleString("sv-SE", { timeZone: SITE_TIME_ZONE, dateStyle: "short", timeStyle: "short" })
    .replace(" ", "T");
}

export function fromDateTimeField(value: string): string | null {
  return value ? new Date(`${value}:00${SITE_UTC_OFFSET}`).toISOString() : null;
}
