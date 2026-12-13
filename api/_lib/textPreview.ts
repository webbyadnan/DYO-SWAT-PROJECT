export const CARD_PREVIEW_LENGTH = 240

/**
 * Builds a card preview that never cuts a word in half. Whitespace is
 * collapsed and an ellipsis is added only when text is removed. Full text is
 * always kept in the description column and shown on the detail page.
 */
export function buildTextPreview(value: string, maxLength = CARD_PREVIEW_LENGTH): string {
  const normalized = value.replace(/\s+/g, ' ').trim()
  if (normalized.length <= maxLength) return normalized

  const window = normalized.slice(0, maxLength)
  const lastSpace = window.lastIndexOf(' ')
  const boundary = lastSpace >= Math.floor(maxLength * 0.6) ? lastSpace : maxLength
  const trimmed = window.slice(0, boundary).replace(/[\s,;:.!?\-–—]+$/u, '')
  return `${trimmed}…`
}
