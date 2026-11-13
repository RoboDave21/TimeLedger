/**
 * Search matching used by pickers: every word typed must appear somewhere in
 * the searchable text (case-insensitive, any order). "alp 010" matches
 * "Alpha migration AB123.010". An empty query matches everything.
 */

export function queryWords(query: string): string[] {
  return query.toLowerCase().split(/\s+/).filter(Boolean)
}

export function matchesAllWords(text: string, words: string[]): boolean {
  if (words.length === 0) return true
  const haystack = text.toLowerCase()
  return words.every((w) => haystack.includes(w))
}
