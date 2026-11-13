import { describe, expect, it } from 'vitest'
import { assignProjectColors, OTHER_COLOR_SLOT } from './projectColors'

describe('assignProjectColors', () => {
  it('gives the distinct colours by rank of hours', () => {
    const slots = assignProjectColors(
      new Map([
        ['small', 100],
        ['big', 900],
        ['mid', 500]
      ])
    )
    expect(slots.get('big')).toBe(0)
    expect(slots.get('mid')).toBe(1)
    expect(slots.get('small')).toBe(2)
  })
  it('lets projects beyond the palette share the "other" colour', () => {
    const hours = new Map(Array.from({ length: 10 }, (_, i) => [`p${i}`, 1000 - i * 10]))
    const slots = assignProjectColors(hours, new Map(), 8)
    expect(slots.get('p7')).toBe(7)
    expect(slots.get('p8')).toBe(OTHER_COLOR_SLOT)
    expect(slots.get('p9')).toBe(OTHER_COLOR_SLOT)
  })
  it('ranks secondary projects after the primary ones and breaks ties by id', () => {
    const slots = assignProjectColors(
      new Map([
        ['b', 500],
        ['a', 500]
      ]),
      new Map([
        ['a', 9999],
        ['c', 2000]
      ])
    )
    expect([slots.get('a'), slots.get('b'), slots.get('c')]).toEqual([0, 1, 2])
  })
  it('ignores projects without hours', () => {
    expect(assignProjectColors(new Map([['x', 0]])).has('x')).toBe(false)
  })
})
