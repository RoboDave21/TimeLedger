import { beforeEach, describe, expect, it } from 'vitest'
import { weekSegmentOf } from '@shared/calendar'
import { dayEntry, iv, testProject, withDays } from '@shared/demo'
import { getDayEntry } from '@shared/rules'
import { undo, useHistoryStore } from '../history'
import { getData } from '../store'
import { setupStore } from '../testSetup'
import { swapRowTarget } from './rowSwapActions'

// TEST_TODAY is Friday 2026-11-13; the segment of this week starts on Monday 9 Nov.
const WEEK = '2026-11-09'
const segment = weekSegmentOf(WEEK)
const day = (date: string) => getDayEntry(getData(), date)?.allocations

function setup(): void {
  setupStore((data) => {
    data.projects.projects.push(
      testProject('prj-s', { subPositions: [{ id: 's1', name: 'Design', ending: '.3' }] })
    )
    withDays(data, [
      dayEntry('2026-11-09', [iv('07:00', '15:30')], {
        allocations: [{ projectId: 'prj-a', hc: 600, note: 'Review' }]
      }),
      dayEntry('2026-11-10', [iv('07:00', '15:30')], {
        allocations: [
          { projectId: 'prj-b', hc: 100, note: 'Call' },
          { projectId: 'prj-a', hc: 200, note: 'Plan' }
        ]
      })
    ])
    data.weekAllocations = { [WEEK]: [{ projectId: 'prj-a', hc: 300 }] }
  })
}

describe('swapRowTarget', () => {
  beforeEach(setup)

  it('moves days and week-level hours with notes, as one undo step', () => {
    const before = getData()
    const steps = useHistoryStore.getState().past.length
    expect(swapRowTarget(segment, 'prj-a', 'prj-s/s1')).toBe(true)
    expect(day('2026-11-09')).toEqual([
      { projectId: 'prj-s', subPositionId: 's1', hc: 600, note: 'Review' }
    ])
    expect(getData().weekAllocations[WEEK]).toEqual([
      { projectId: 'prj-s', subPositionId: 's1', hc: 300 }
    ])
    expect(useHistoryStore.getState().past.length).toBe(steps + 1)
    expect(useHistoryStore.getState().past.at(-1)?.label).toBe('swapRowProject')
    undo()
    expect(getData()).toBe(before)
  })

  it('merges into a target that has a row: hours added, both notes kept', () => {
    swapRowTarget(segment, 'prj-a', 'prj-b')
    expect(day('2026-11-10')).toEqual([{ projectId: 'prj-b', hc: 300, note: 'Call\nPlan' }])
    expect(day('2026-11-09')).toEqual([{ projectId: 'prj-b', hc: 600, note: 'Review' }])
  })

  it('does nothing for the same target, refuses an unknown one', () => {
    expect(swapRowTarget(segment, 'prj-a', 'prj-a')).toBe(false)
    expect(() => swapRowTarget(segment, 'prj-a', 'nope')).toThrow()
  })
})
