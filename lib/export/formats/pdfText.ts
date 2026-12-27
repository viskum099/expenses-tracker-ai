/**
 * The PDF's built-in fonts only cover Western European text (Windows-1252).
 * Anything else, such as emoji or Devanagari, would print as garbage.
 */
const UNSUPPORTED = /[^\x20-\x7e\xa0-\xff€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]/gu;

export function toPdfText(text: string): string {
  return text.normalize("NFC").replace(/\s/g, " ").replace(UNSUPPORTED, "?");
}

export function hasUnsupportedPdfText(text: string): boolean {
  return text.normalize("NFC").replace(/\s/g, " ").search(UNSUPPORTED) !== -1;
}
