import { describe, expect, it } from 'vitest'
import { CATEGORY_PALETTE, isPaletteColour, nextFreeColor } from './categoryPalette'

describe('category palette', () => {
  it('nextFreeColor picks the first unused colour, ignoring case', () => {
    expect(nextFreeColor([])).toBe(CATEGORY_PALETTE[0].hex)
    expect(nextFreeColor(['#64748B', '#7c3aed'])).toBe(CATEGORY_PALETTE[2].hex)
  })

  it('nextFreeColor cycles when every colour is taken', () => {
    const all = [...CATEGORY_PALETTE.map((c) => c.hex), '#000000']
    expect(nextFreeColor(all)).toBe(CATEGORY_PALETTE[1].hex)
  })

  it('isPaletteColour', () => {
    expect(isPaletteColour('#0891B2')).toBe(true)
    expect(isPaletteColour('#123456')).toBe(false)
  })
})
