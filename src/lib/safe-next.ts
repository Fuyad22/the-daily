/**
 * The page to go to after signing in, taken from the address bar. Only a page on
 * this site is accepted: anyone can send a link to /login with any `next` in it.
 */
export function safeNext(value: string | string[] | null | undefined): string | null {
  if (typeof value !== "string" || !value.startsWith("/")) return null;

  const here = "http://this-site.invalid";
  if (!URL.canParse(value, here)) return null;
  const url = new URL(value, here);

  // "/..//example.com" is on this site until its path is cleaned up, and then
  // reads "//example.com", which browsers take for another site.
  if (url.origin !== here || url.pathname.startsWith("//")) return null;
  return url.pathname + url.search + url.hash;
}
