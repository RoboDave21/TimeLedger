import { beforeEach, describe, expect, it } from 'vitest'
import { weekSegmentOf, weekSegmentsOfMonth } from '@shared/calendar'
import { dayEntry, iv, testProject, withDays } from '@shared/demo'
import { getDayEntry } from '@shared/rules'
import { undo, useHistoryStore } from '../history'
import { getData } from '../store'
import { setupStore } from '../testSetup'
import { clearRowHours, swapRowTargetIn } from './rowRemoveActions'

// Hours in October 2026 (two weeks) and on 29 Sep, the September part of the split week.
const day = (date: string) => getDayEntry(getData(), date)?.allocations ?? []
const steps = () => useHistoryStore.getState().past.length
const october = weekSegmentsOfMonth(2026, 10)
const week = weekSegmentOf('2026-10-12')

function setup(): void {
  setupStore((data) => {
    data.projects.projects.push(testProject('prj-n'))
    withDays(data, [
      dayEntry('2026-09-29', [iv('07:00', '15:00')], {
        allocations: [{ projectId: 'prj-a', hc: 800 }]
      }),
      dayEntry('2026-10-01', [iv('07:00', '15:00')], {
        allocations: [{ projectId: 'prj-a', hc: 700 }]
      }),
      dayEntry('2026-10-13', [iv('07:00', '15:00')], {
        allocations: [
          { projectId: 'prj-a', hc: 300, note: 'Call' },
          { projectId: 'prj-b', hc: 100 }
        ]
      })
    ])
    data.weekAllocations = { '2026-10-12': [{ projectId: 'prj-a', hc: 200 }] }
  })
}

describe('clearRowHours', () => {
  beforeEach(setup)

  it('removes a week row with hours as one undo step; undo brings it all back', () => {
    const before = getData()
    const n = steps()
    expect(clearRowHours([week], 'prj-a', 'removeRow')).toBe(true)
    expect(day('2026-10-13')).toEqual([{ projectId: 'prj-b', hc: 100 }])
    expect(getData().weekAllocations['2026-10-12'] ?? []).toEqual([])
    // Another week of the month is not touched.
    expect(day('2026-10-01')).toEqual([{ projectId: 'prj-a', hc: 700 }])
    expect(steps()).toBe(n + 1)
    expect(useHistoryStore.getState().past.at(-1)?.label).toBe('removeRow')
    undo()
    expect(getData()).toBe(before)
  })

  it('changes nothing and records no step for an empty row', () => {
    const before = getData()
    const n = steps()
    expect(clearRowHours([week], 'prj-n', 'removeRow')).toBe(false)
    expect(getData()).toBe(before)
    expect(steps()).toBe(n)
  })

  it('removes a month row in every week of the month, not the other month', () => {
    const n = steps()
    expect(clearRowHours(october, 'prj-a', 'removeRow')).toBe(true)
    expect(day('2026-10-01')).toEqual([])
    expect(day('2026-10-13')).toEqual([{ projectId: 'prj-b', hc: 100 }])
    expect(getData().weekAllocations['2026-10-12'] ?? []).toEqual([])
    expect(day('2026-09-29')).toEqual([{ projectId: 'prj-a', hc: 800 }])
    expect(steps()).toBe(n + 1)
  })
})

describe('swapRowTargetIn', () => {
  beforeEach(setup)

  it('moves a month row to another target in every week, one undo step', () => {
    const before = getData()
    const n = steps()
    expect(swapRowTargetIn(october, 'prj-a', 'prj-n')).toBe(true)
    expect(day('2026-10-01')).toEqual([{ projectId: 'prj-n', hc: 700 }])
    expect(getData().weekAllocations['2026-10-12']).toEqual([{ projectId: 'prj-n', hc: 200 }])
    expect(day('2026-09-29')).toEqual([{ projectId: 'prj-a', hc: 800 }])
    expect(steps()).toBe(n + 1)
    undo()
    expect(getData()).toBe(before)
  })
})
