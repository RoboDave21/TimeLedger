import { describe, expect, it } from 'vitest'
import { weekSegmentOf } from '../calendar/monthSegments'
import { dayEntry, iv, testData, testProject, withDays } from '../demo/fixtures'
import { likeLastWeekSource, planLikeLastWeek, roundToStep } from './likeLastWeek'

const TODAY = '2026-11-13'

describe('planLikeLastWeek', () => {
  it('applies last week shares to this segment, rounded to quarter hours', () => {
    const prev = new Map([
      ['a', 2000],
      ['b', 1000]
    ])
    // Last week 40 h worked: a 50 %, b 25 %. This segment 30 h.
    const plan = planLikeLastWeek({
      previousByProject: prev,
      previousWorkedHc: 4000,
      thisWorkedHc: 3000,
      capHc: 3000
    })
    expect([...plan.entries()]).toEqual([
      ['a', 1500],
      ['b', 750]
    ])
  })
  it('uses the allocated sum when last week has no worked hours', () => {
    const plan = planLikeLastWeek({
      previousByProject: new Map([['a', 500]]),
      previousWorkedHc: 0,
      thisWorkedHc: 1000,
      capHc: 1000
    })
    expect(plan.get('a')).toBe(1000)
  })
  it('never assigns more than the cap in total', () => {
    // Rounding up both shares would give 10.5 h of 10.1 h.
    const plan = planLikeLastWeek({
      previousByProject: new Map([
        ['a', 513],
        ['b', 513]
      ]),
      previousWorkedHc: 1000,
      thisWorkedHc: 1010,
      capHc: 1010
    })
    expect(plan.get('a')).toBe(525)
    expect(plan.get('b')).toBe(485)
    const capped = planLikeLastWeek({
      previousByProject: new Map([['a', 1000]]),
      previousWorkedHc: 1000,
      thisWorkedHc: 800,
      capHc: 300
    })
    expect(capped.get('a')).toBe(300)
  })
  it('returns nothing without a base or without hours this week', () => {
    const input = { previousWorkedHc: 4000, thisWorkedHc: 3000, capHc: 3000 }
    expect(planLikeLastWeek({ ...input, previousByProject: new Map() }).size).toBe(0)
    expect(
      planLikeLastWeek({ ...input, previousByProject: new Map([['a', 500]]), thisWorkedHc: 0 }).size
    ).toBe(0)
  })
  it('rounds to the step', () => {
    expect(roundToStep(112)).toBe(100)
    expect(roundToStep(113)).toBe(125)
  })
})

describe('likeLastWeekSource', () => {
  it('reads the whole previous ISO week, day and week-level hours, active projects only', () => {
    const data = testData(TODAY)
    data.projects.projects = [
      testProject('a'),
      testProject('b'),
      testProject('old', { status: 'archived' })
    ]
    withDays(data, [
      // Week 44: 26 Oct - 1 Nov (split between October and November).
      dayEntry('2026-10-26', [iv('07:00', '15:30')], {
        allocations: [{ projectId: 'a', hc: 400 }]
      }),
      dayEntry('2026-10-27', [iv('07:00', '15:30')], {
        allocations: [{ projectId: 'old', hc: 200 }]
      })
    ])
    data.weekAllocations = {
      '2026-10-26': [{ projectId: 'b', hc: 300 }],
      '2026-11-01': [{ projectId: 'a', hc: 100 }],
      '2026-11-02': [{ projectId: 'b', hc: 999 }]
    }
    // The first November segment (2 - 8 Nov) copies week 44 as a whole.
    const src = likeLastWeekSource(data, weekSegmentOf('2026-11-04'), TODAY)
    expect(src.previousWorkedHc).toBe(1600)
    expect([...src.previousByProject.entries()].sort()).toEqual([
      ['a', 500],
      ['b', 300]
    ])
  })
})
