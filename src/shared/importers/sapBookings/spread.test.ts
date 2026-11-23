import { describe, expect, it } from 'vitest'
import { testData } from '../../demo/fixtures'
import { createRng } from '../../demo/rng'
import { periodSegments } from './period'
import { sapData, TODAY, OCTOBER, workDays } from './sapTestData'
import { segmentWeights, spreadHc } from './spread'

const sum = (list: number[]) => list.reduce((s, v) => s + v, 0)

describe('spreadHc', () => {
  it('spreads 7 h over 5 parts with odd worked hours exactly', () => {
    const parts = spreadHc(700, [1650, 4125, 3100, 4075, 3875])
    expect(sum(parts)).toBe(700)
    // 700 * w / 16825 = 68.65, 171.62, 128.98, 169.54, 161.22 -> floors 68,171,128,169,161 (697),
    // the 3 hundredths left go to the largest remainders: .98, .65, .62.
    expect(parts).toEqual([69, 172, 129, 169, 161])
  })

  it('gives parts without worked hours nothing', () => {
    expect(spreadHc(1000, [0, 3, 0, 3, 0])).toEqual([0, 500, 0, 500, 0])
  })

  it('breaks ties towards the earlier part, every time the same', () => {
    expect(spreadHc(1, [1, 1, 1])).toEqual([1, 0, 0])
    expect(spreadHc(2, [1, 1, 1])).toEqual([1, 1, 0])
    expect(spreadHc(100, [1, 1, 1])).toEqual([34, 33, 33])
  })

  it('never loses a hundredth for many awkward splits', () => {
    const rng = createRng(42)
    for (let round = 0; round < 2000; round++) {
      const n = rng.int(1, 6)
      const weights = Array.from({ length: n }, () => rng.int(0, 4500))
      if (sum(weights) === 0) weights[0] = 1
      const total = rng.int(0, 20000)
      const parts = spreadHc(total, weights)
      expect(sum(parts)).toBe(total)
      parts.forEach((p, i) => {
        // Each part is its exact share rounded down or up by one hundredth at most.
        const exact = (total * weights[i]) / sum(weights)
        expect(Math.abs(p - exact)).toBeLessThan(1)
        if (weights[i] === 0) expect(p).toBe(0)
      })
    }
  })

  it('refuses a negative total or no weights', () => {
    expect(() => spreadHc(-1, [1])).toThrow()
    expect(() => spreadHc(5, [0, 0])).toThrow()
    expect(spreadHc(0, [0, 0])).toEqual([0, 0])
  })
})

describe('segmentWeights', () => {
  it('weighs the week parts of a month by worked hours', () => {
    const w = segmentWeights(sapData(), periodSegments(OCTOBER), TODAY)
    expect(w.basis).toBe('worked')
    // Oct 2026: Thu-Fri 1-2 (2 days), 5-9, 12-16, 19-23 (5 days), 27-30 (26th is a holiday).
    const [a, b, c, d, e] = w.istHc
    expect(b).toBeGreaterThan(3500)
    expect([c, d]).toEqual([b, b])
    expect(a).toBeLessThan(b / 2)
    expect(e).toBeLessThan(b)
    expect(w.weights).toEqual(w.istHc)
  })

  it('uses the target hours when the month has no worked hours at all', () => {
    const w = segmentWeights(testData(TODAY, [2026]), periodSegments(OCTOBER), TODAY)
    expect(w.basis).toBe('target')
    expect(w.istHc).toEqual([0, 0, 0, 0, 0])
    expect(w.weights.every((v) => v > 0)).toBe(true)
    expect(w.weights[0]).toBeLessThan(w.weights[1])
  })

  it('falls back to the number of days when there are no target hours either', () => {
    const data = testData(TODAY, [2026])
    data.settings.targetHcByWeekday = [0, 0, 0, 0, 0, 0, 0]
    const w = segmentWeights(data, periodSegments(OCTOBER), TODAY)
    expect(w.basis).toBe('days')
    expect(w.weights).toEqual([4, 7, 7, 7, 6])
  })

  it('gives a part with 0 worked hours 0 when others have some', () => {
    const data = workDays(testData(TODAY, [2026]), '2026-10-05', '2026-10-09')
    const w = segmentWeights(data, periodSegments(OCTOBER), TODAY)
    expect(w.weights[1]).toBeGreaterThan(0)
    expect(w.weights.filter((_, i) => i !== 1)).toEqual([0, 0, 0, 0])
  })
})
