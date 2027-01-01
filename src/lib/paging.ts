/** The page number in the address bar, as a whole number from 1 up. */
export function pageNumber(value: string | string[] | undefined): number {
  const page = Number(value);
  return Number.isInteger(page) && page > 0 && page < 100_000 ? page : 1;
}

/** One value from the address bar, or "" when it is missing or repeated. */
export function param(value: string | string[] | undefined): string {
  return typeof value === "string" ? value.trim() : "";
}

/** An address with these values in it, leaving out the empty ones. */
export function withQuery(path: string, values: Record<string, string | number | undefined>) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value) query.set(key, String(value));
  }
  return query.size > 0 ? `${path}?${query}` : path;
}
