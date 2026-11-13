import { describe, expect, it } from 'vitest'
import { likeLastWeekTotals, planLikeLastWeek } from './likeLastWeek'

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0)

describe('likeLastWeekTotals', () => {
  it('applies last week shares to this week, rounded to quarter hours', () => {
    const prev = new Map([
      ['a', 2000],
      ['b', 1000]
    ])
    // Last week 40 h worked: a 50 %, b 25 %. This week 30 h.
    const totals = likeLastWeekTotals(prev, 4000, 3000)
    expect([...totals.entries()]).toEqual([
      ['a', 1500],
      ['b', 750]
    ])
  })
  it('uses the allocated sum when last week has no worked hours', () => {
    const totals = likeLastWeekTotals(new Map([['a', 500]]), 0, 1000)
    expect(totals.get('a')).toBe(1000)
  })
  it('returns nothing without a base or without hours this week', () => {
    expect(likeLastWeekTotals(new Map(), 4000, 3000).size).toBe(0)
    expect(likeLastWeekTotals(new Map([['a', 500]]), 4000, 0).size).toBe(0)
  })
})

describe('planLikeLastWeek', () => {
  it('spreads each project over the days without exceeding the day', () => {
    const plan = planLikeLastWeek({
      previousByProject: new Map([
        ['a', 3600],
        ['b', 400]
      ]),
      previousWorkedHc: 4000,
      workedByDay: [800, 800, 800, 800, 800]
    })
    const a = plan.byProject.get('a') ?? []
    const b = plan.byProject.get('b') ?? []
    expect(sum(a)).toBe(3600)
    expect(sum(b)).toBe(400)
    for (let i = 0; i < 5; i++) expect(a[i] + b[i]).toBeLessThanOrEqual(800)
  })
  it('leaves days without worked hours empty', () => {
    const plan = planLikeLastWeek({
      previousByProject: new Map([['a', 2000]]),
      previousWorkedHc: 4000,
      workedByDay: [800, 0, 800, 0, 0]
    })
    expect(plan.byProject.get('a')).toEqual([400, 0, 400, 0, 0])
  })
})
