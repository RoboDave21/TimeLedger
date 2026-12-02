import { describe, expect, it } from 'vitest'
import { bookedKey, type BookedIndex } from '../booking/booked'
import { weekSegmentOf, weekSegmentsOfMonth } from '../calendar/monthSegments'
import { dayEntry, testData, testProject, withDays } from '../demo/fixtures'
import type { Allocation, AppData } from '../types'
import { planRowAcross } from './rowPlans'

const a = (projectId: string, hc: number): Allocation => ({ projectId, hc })

/** October 2026: hours in two weeks and on 29 Sep (the other month of the first, split week). */
function octoberData(): AppData {
  const data = testData('2026-11-26')
  data.projects.projects = [testProject('old'), testProject('new')]
  withDays(data, [
    dayEntry('2026-09-29', [], { allocations: [a('old', 800)] }),
    dayEntry('2026-10-01', [], { allocations: [a('old', 700)] }),
    dayEntry('2026-10-13', [], { allocations: [a('old', 300), a('new', 100)] })
  ])
  data.weekAllocations['2026-10-12'] = [a('old', 200)]
  return data
}

describe('planRowAcross', () => {
  const month = weekSegmentsOfMonth(2026, 10)

  it('adds up the plans of all segments and names the weeks with hours', () => {
    const plan = planRowAcross(octoberData(), month, 'old', 'new', new Map())
    expect(plan.dates).toEqual(['2026-10-01', '2026-10-13'])
    expect(plan.dayHc).toBe(1000)
    expect(plan.weekHc).toBe(200)
    expect(plan.movedHc).toBe(1200)
    expect(plan.targetHc).toBe(100)
    expect(plan.weeks).toEqual(['2026-10-01', '2026-10-12'])
    // 29 Sep belongs to September: it keeps its hours.
    expect(plan.staysOn).toEqual(['2026-09-29'])
  })

  it('is the plan of removing a row when there is no target', () => {
    const booked: BookedIndex = new Map([
      [bookedKey('2026-10-13', 'old'), 300],
      [bookedKey('2026-10-12', 'old', 'week'), 200]
    ])
    const plan = planRowAcross(octoberData(), month, 'old', null, booked)
    expect(plan.movedHc).toBe(1200)
    expect(plan.bookedHc).toBe(500)
    expect(plan.targetHc).toBe(0)
  })

  it('is empty for a row without hours, and a week alone is one segment', () => {
    expect(planRowAcross(octoberData(), month, 'new2', null, new Map()).movedHc).toBe(0)
    const week = planRowAcross(octoberData(), [weekSegmentOf('2026-10-12')], 'old', null, new Map())
    expect(week.movedHc).toBe(500)
    expect(week.weeks).toEqual(['2026-10-12'])
  })
})
