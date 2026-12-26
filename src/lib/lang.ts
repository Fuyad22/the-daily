/**
 * `lang` for text that editors type in either language: "bn" when it contains
 * Bangla letters, otherwise undefined so it inherits the page's. It drives the
 * :lang(bn) rules in globals.css and tells screen readers which voice to use.
 */
export function langOf(text: string | null | undefined): "bn" | undefined {
  return text && /[\u0980-\u09ff]/.test(text) ? "bn" : undefined;
}
