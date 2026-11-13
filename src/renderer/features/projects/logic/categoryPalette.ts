/**
 * The fixed colours a category can have. Stored as hex (Category.color) because
 * charts and exports need a plain colour; the values are the built-in category
 * colours plus the light-theme project palette of tokens.css, so they sit well
 * in both themes as small dots (CategoryDot adds a ring for dark mode).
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
  { key: 'blue', hex: '#3b6fb6' }, // --color-project-1
  { key: 'teal', hex: '#2f9a88' }, // --color-project-3
  { key: 'olive', hex: '#6e9b36' }, // --color-project-6
  { key: 'rose', hex: '#cc5a82' }, // --color-project-5
  { key: 'brown', hex: '#9b6c4e' } // --color-project-8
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
