// Treat omitted vowel accents as a search convenience, keeping ñ distinct from n.
export function normalizeSearch(text: string) {
  return text
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0301\u0308]/g, '')
    .normalize('NFC')
    .replace(/[¿?¡!]/g, '')
    .trim();
}
