/**
 * The fixed colours a category or a project can have. Stored as hex
 * (Category.color, Project.color) because charts and exports need a plain
 * colour. Mid-tone values that read on both themes, as small dots (with the
 * ring of --color-dot-ring) and as bar segments.
 */

export interface PaletteColour {
  /** Key of the colour's name in the dictionary (`projects.categories.colours.<key>`). */
  key: 'slate' | 'violet' | 'cyan' | 'amber' | 'pink' | 'blue' | 'teal' | 'olive' | 'rose' | 'brown'
  hex: string
}

export const CATEGORY_PALETTE: readonly PaletteColour[] = [
  { key: 'slate', hex: '#64748b' }, // built-in: Cost center
  { key: 'violet', hex: '#7c3aed' }, // built-in: Development
  { key: 'cyan', hex: '#0891b2' }, // built-in: Execution
  { key: 'amber', hex: '#d97706' }, // built-in: Offers
  { key: 'pink', hex: '#be185d' }, // built-in: Other
  { key: 'blue', hex: '#3b6fb6' },
  { key: 'teal', hex: '#2f9a88' },
  { key: 'olive', hex: '#6e9b36' },
  { key: 'rose', hex: '#cc5a82' },
  { key: 'brown', hex: '#9b6c4e' }
]

export function sameColour(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase()
}

/** True when the colour is one of the palette (a stored colour from older data may not be). */
export function isPaletteColour(colour: string): boolean {
  return CATEGORY_PALETTE.some((c) => sameColour(c.hex, colour))
}

/** First palette colour no category uses yet (cycles when all are taken). */
export function nextFreeColor(used: readonly string[]): string {
  const free = CATEGORY_PALETTE.find((c) => !used.some((u) => sameColour(u, c.hex)))
  return (free ?? CATEGORY_PALETTE[used.length % CATEGORY_PALETTE.length]).hex
}
