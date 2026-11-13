import { describe, expect, it } from 'vitest'
import { computePosition } from './position'

const view = { width: 1000, height: 800 }
const anchor = { x: 100, y: 100, width: 80, height: 30 }
const size = { width: 200, height: 150 }
const xy = (p: { x: number; y: number; side: string }) => ({ x: p.x, y: p.y, side: p.side })

describe('computePosition', () => {
  it('places below, aligned to the start of the anchor', () => {
    expect(xy(computePosition(anchor, size, view, { placement: 'bottom-start' }))).toEqual({
      x: 100,
      y: 134,
      side: 'bottom'
    })
  })

  it('aligns to the end', () => {
    const mid = { x: 500, y: 100, width: 80, height: 30 }
    const p = computePosition(mid, size, view, { placement: 'bottom-end' })
    expect(p.x).toBe(380)
  })

  it('flips to the top when there is no room below', () => {
    const low = { x: 100, y: 700, width: 80, height: 30 }
    const p = computePosition(low, size, view, { placement: 'bottom-start' })
    expect(p.side).toBe('top')
    expect(p.y).toBe(700 - 150 - 4)
  })

  it('uses the side with more room and limits the height when neither side fits', () => {
    const tall = { width: 200, height: 790 }
    const below = computePosition(anchor, tall, view, { placement: 'bottom-start' })
    expect(below.side).toBe('bottom')
    expect(below.maxHeight).toBe(800 - 130 - 4 - 8)
    expect(below.y).toBe(134) // stays attached to the anchor instead of covering it

    const lowAnchor = { x: 100, y: 600, width: 80, height: 30 }
    const above = computePosition(lowAnchor, tall, view, { placement: 'bottom-start' })
    expect(above.side).toBe('top')
    expect(above.maxHeight).toBe(600 - 4 - 8)
    expect(above.y).toBe(8)
  })

  it('clamps horizontally inside the window', () => {
    const right = { x: 950, y: 100, width: 40, height: 30 }
    const p = computePosition(right, size, view, { placement: 'bottom-start' })
    expect(p.x).toBe(1000 - 200 - 8)
  })

  it('places to the right and flips left at the edge', () => {
    expect(computePosition(anchor, size, view, { placement: 'right-start' }).x).toBe(184)
    const edge = { x: 900, y: 100, width: 40, height: 30 }
    const p = computePosition(edge, size, view, { placement: 'right-start' })
    expect(p.side).toBe('left')
    expect(p.x).toBe(900 - 200 - 4)
  })

  it('centres on the anchor', () => {
    const p = computePosition(anchor, { width: 40, height: 20 }, view, { placement: 'top' })
    expect(xy(p)).toEqual({ x: 120, y: 76, side: 'top' })
  })
})
