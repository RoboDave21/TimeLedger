import { describe, expect, it } from 'vitest'
import { distributeTotal, roundToStep } from './distribute'

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0)

describe('distributeTotal', () => {
  it('spreads proportionally to the free hours in quarter hours', () => {
    const d = distributeTotal([800, 800, 800, 800, 400], 2000)
    expect(d.values).toEqual([450, 450, 450, 425, 225])
    expect(sum(d.values)).toBe(2000)
    expect(d.shortHc).toBe(0)
  })
  it('adds up exactly even when the total is not a multiple of 0.25 h', () => {
    const d = distributeTotal([850, 850, 850], 1010)
    expect(sum(d.values)).toBe(1010)
    expect(d.values.filter((v) => v % 25 !== 0)).toHaveLength(1)
  })
  it('skips days without free hours', () => {
    const d = distributeTotal([0, 850, 0, 850], 1000)
    expect(d.values).toEqual([0, 500, 0, 500])
  })
  it('never gives a day more than its free hours', () => {
    const d = distributeTotal([30, 900], 900)
    expect(d.values[0]).toBeLessThanOrEqual(30)
    expect(sum(d.values)).toBe(900)
  })
  it('fills everything and reports the rest when the total is too large', () => {
    const d = distributeTotal([800, 320], 1500)
    expect(d.values).toEqual([800, 320])
    expect(d.assignedHc).toBe(1120)
    expect(d.shortHc).toBe(380)
  })
  it('returns zeros for a zero total or no free hours', () => {
    expect(distributeTotal([800, 800], 0).values).toEqual([0, 0])
    expect(distributeTotal([0, 0], 500)).toEqual({ values: [0, 0], assignedHc: 0, shortHc: 500 })
  })
})

describe('roundToStep', () => {
  it('rounds to quarter hours', () => {
    expect(roundToStep(2337)).toBe(2325)
    expect(roundToStep(2338)).toBe(2350)
    expect(roundToStep(12)).toBe(0)
  })
})
