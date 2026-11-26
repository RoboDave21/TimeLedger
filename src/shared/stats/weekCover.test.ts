import { describe, expect, it } from 'vitest'
import { dayEntry, iv, testData, testProject, withDays } from '../demo/fixtures'
import type { AppData } from '../types'
import { fillDayAmount } from './fill'
import { dayCoverOf, weekCover, type CoverDay } from './weekCover'

const H = 100
/** A day with `worked` hours and `own` hours on projects. */
const day = (worked: number, own = 0): CoverDay => ({
  workOnlyHc: worked * H,
  allocatedHc: own * H
})
const fiveDays = (first: CoverDay = day(8)) => [first, day(8), day(8), day(8), day(8)]

describe('weekCover', () => {
  it('week-only booking: the week covers every day', () => {
    const c = weekCover(fiveDays(), 40 * H)
    expect(c.coveredHc).toEqual([800, 800, 800, 800, 800])
    expect(c.openHc).toEqual([0, 0, 0, 0, 0])
    expect(c.openTotalHc).toBe(0)
    expect(c.weekOverHc).toBe(0)
  })

  it('mixed: Monday exact, the week covers Tuesday to Friday', () => {
    const c = weekCover(fiveDays(day(8, 8)), 32 * H)
    expect(c.coveredHc).toEqual([0, 800, 800, 800, 800])
    expect(c.openHc).toEqual([0, 0, 0, 0, 0])
  })

  it('partial cover: 30 of 32 open hours leave 0.5 h on each day', () => {
    const c = weekCover(fiveDays(day(8, 8)), 30 * H)
    expect(c.openHc).toEqual([0, 50, 50, 50, 50])
    expect(c.openTotalHc).toBe(200)
    expect(c.weekOverHc).toBe(0)
  })

  it('week-level hours larger than the open rests: the week is over by the excess', () => {
    const c = weekCover(fiveDays(), 45 * H)
    expect(c.openHc).toEqual([0, 0, 0, 0, 0])
    expect(c.weekOverHc).toBe(500)
  })

  it('a day over-assigned by its own hours is not covered and stays over on its own', () => {
    const c = weekCover(fiveDays(day(8, 10)), 32 * H)
    expect(c.coveredHc).toEqual([0, 800, 800, 800, 800])
    expect(c.openHc).toEqual([0, 0, 0, 0, 0])
    expect(c.weekOverHc).toBe(0)
  })

  it('covers days without own project hours first, then the other days', () => {
    const first = weekCover(fiveDays(day(8, 6)), 30 * H)
    expect(first.coveredHc).toEqual([0, 750, 750, 750, 750])
    expect(first.openHc[0]).toBe(200)
    const more = weekCover(fiveDays(day(8, 6)), 33 * H)
    expect(more.coveredHc).toEqual([100, 800, 800, 800, 800])
    expect(more.openHc).toEqual([100, 0, 0, 0, 0])
  })

  it('spreads in proportion to the rests without losing a hundredth', () => {
    expect(weekCover([day(8), day(4)], 6 * H).coveredHc).toEqual([400, 200])
    const c = weekCover([day(8), day(8), day(8)], 10 * H)
    expect(c.coveredHc).toEqual([334, 333, 333])
    expect(c.openTotalHc).toBe(1400)
  })

  it('days without work get nothing; no week-level hours change nothing', () => {
    expect(weekCover([day(0), day(8, 2)], 0).openHc).toEqual([0, 600])
    expect(weekCover([day(0), day(0)], 5 * H).weekOverHc).toBe(500)
  })
})

const TODAY = '2026-11-26'
// 07:00-15:30 = 8 h after the break.
const full = () => [iv('07:00', '15:30')]

function data(): AppData {
  const d = testData(TODAY)
  d.projects.projects = [testProject('a'), testProject('b')]
  withDays(d, [
    // Week 45: Monday exact, a Saturday with 4 h of work.
    dayEntry('2026-11-02', full(), { allocations: [{ projectId: 'a', hc: 800 }] }),
    dayEntry('2026-11-03', full()),
    dayEntry('2026-11-04', full()),
    dayEntry('2026-11-05', full()),
    // Friday has no break rule here.
    dayEntry('2026-11-06', [iv('07:00', '15:00')]),
    dayEntry('2026-11-07', [iv('07:00', '11:00')]),
    // Week 40 is split: 28 - 30 Sep and 1 - 4 Oct.
    dayEntry('2026-09-29', full()),
    dayEntry('2026-10-01', full())
  ])
  d.weekAllocations = {
    '2026-11-02': [
      { projectId: 'a', hc: 2000 },
      { projectId: 'b', hc: 1600 }
    ],
    '2026-09-28': [{ projectId: 'b', hc: 300 }],
    '2026-10-01': [{ projectId: 'b', hc: 800 }]
  }
  return d
}

describe('dayCoverOf', () => {
  it('a weekend day with work is covered like any other day', () => {
    // 36 h week-level hours on 32 h (Tue-Fri) + 4 h (Saturday) open.
    expect(dayCoverOf(data(), '2026-11-07', TODAY)).toEqual({ coveredHc: 400, openHc: 0 })
    expect(dayCoverOf(data(), '2026-11-03', TODAY)).toEqual({ coveredHc: 800, openHc: 0 })
    expect(dayCoverOf(data(), '2026-11-02', TODAY)).toEqual({ coveredHc: 0, openHc: 0 })
  })

  it('a split week: each day uses its own month part', () => {
    expect(dayCoverOf(data(), '2026-09-29', TODAY)).toEqual({ coveredHc: 300, openHc: 500 })
    expect(dayCoverOf(data(), '2026-10-01', TODAY)).toEqual({ coveredHc: 800, openHc: 0 })
  })

  it('fill the rest adds the open rest only', () => {
    expect(fillDayAmount(data(), '2026-09-29', TODAY)).toBe(500)
    expect(fillDayAmount(data(), '2026-10-01', TODAY)).toBe(0)
    expect(fillDayAmount(data(), '2026-11-04', TODAY)).toBe(0)
  })
})
