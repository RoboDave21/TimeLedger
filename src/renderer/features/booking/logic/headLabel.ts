/**
 * Where a booking-table header label may wrap inside a hyphenated word: only
 * after a part longer than three letters, so "Empfänger-PSP-Element" can break
 * as "Empfänger-" / "PSP-Element" while "SL-ST-Art" stays whole.
 */
export function wordGroups(word: string): string[] {
  const groups: string[] = []
  let current = ''
  const parts = word.split('-')
  parts.forEach((part, i) => {
    const last = i === parts.length - 1
    current += last ? part : `${part}-`
    if (last || part.length > 3) {
      groups.push(current)
      current = ''
    }
  })
  return groups
}
