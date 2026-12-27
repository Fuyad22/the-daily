/**
 * `lang` for text that editors type in either language: "bn" when it contains
 * Bangla letters, otherwise undefined so it inherits the page's. It drives the
 * :lang(bn) rules in globals.css and tells screen readers which voice to use.
 */
export function langOf(text: string | null | undefined): "bn" | undefined {
  return text && /[\u0980-\u09ff]/.test(text) ? "bn" : undefined;
}

/**
 * The same for the body of an article: "bn" when most of its letters are Bangla,
 * so that one quoted Bangla word doesn't turn an English story into a Bangla one.
 */
export function langOfBody(html: string): "bn" | undefined {
  const text = html.replace(/<[^>]*>/g, "");
  const bangla = text.match(/[\u0980-\u09ff]/g)?.length ?? 0;
  const latin = text.match(/[a-z]/gi)?.length ?? 0;
  return bangla > latin ? "bn" : undefined;
}
