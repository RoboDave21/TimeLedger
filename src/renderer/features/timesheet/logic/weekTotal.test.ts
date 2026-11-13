import { describe, expect, it } from 'vitest'
import { planWeekTotal } from './weekTotal'

const days = [
  { date: '2026-10-19', workedHc: 830, othersHc: 230 },
  { date: '2026-10-20', workedHc: 920, othersHc: 920 },
  { date: '2026-10-21', workedHc: 0, othersHc: 0 },
  { date: '2026-10-22', workedHc: 830, othersHc: 230 }
]

describe('planWeekTotal', () => {
  it('spreads over the free hours of days with worked hours', () => {
    const plan = planWeekTotal(days, 1000)
    expect(plan.values.map((v) => v.hc)).toEqual([500, 0, 0, 500])
    expect(plan.shortHc).toBe(0)
    expect(plan.freeHc).toBe(1200)
  })
  it('fills the free hours and reports what did not fit', () => {
    const plan = planWeekTotal(days, 1500)
    expect(plan.values.map((v) => v.hc)).toEqual([600, 0, 0, 600])
    expect(plan.shortHc).toBe(300)
  })
  it('clears every day for a total of 0', () => {
    expect(planWeekTotal(days, 0).values.every((v) => v.hc === 0)).toBe(true)
  })
})
