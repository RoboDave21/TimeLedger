import { beforeEach, describe, expect, it } from 'vitest'
import { dayEntry, iv, testProject, withDays } from '@shared/demo'
import { undo } from '../history'
import { getData } from '../store'
import { setupStore } from '../testSetup'
import { fillRemaining, setAllocation } from './allocationActions'
import { deleteProject } from './projectActions'
import {
  clearWeekAllocations,
  fillWeekRemaining,
  setWeekAllocation,
  setWeekAllocationNote
} from './weekAllocationActions'

// TEST_TODAY is Friday 2026-11-13; the segment of this week starts on Monday 9 Nov.
const WEEK = '2026-11-09'
const week = () => getData().weekAllocations[WEEK]

function setup(): void {
  setupStore((data) => {
    data.projects.projects.push(testProject('prj-old', { status: 'archived' }))
    withDays(data, [
      // Previous week: 16 h worked, 6 h on prj-a (day), 2 h on prj-b (week-level), 2 h archived.
      dayEntry('2026-11-02', [iv('07:00', '15:30')], {
        allocations: [
          { projectId: 'prj-a', hc: 600 },
          { projectId: 'prj-old', hc: 200 }
        ]
      }),
      dayEntry('2026-11-03', [iv('07:00', '15:30')]),
      // This week: 16 h worked, 1 h on prj-a for Tuesday.
      dayEntry('2026-11-09', [iv('07:00', '15:30')]),
      dayEntry('2026-11-10', [iv('07:00', '15:30')], {
        allocations: [{ projectId: 'prj-a', hc: 100 }]
      })
    ])
    data.weekAllocations = { '2026-11-02': [{ projectId: 'prj-b', hc: 200 }] }
  })
}

describe('week-level allocation actions', () => {
  beforeEach(setup)

  it('sets, keeps the note, removes and undoes', () => {
    expect(setWeekAllocation(WEEK, 'prj-a', 300)).toBe(true)
    expect(setWeekAllocationNote(WEEK, 'prj-a', 'Workshop')).toBe(true)
    expect(setWeekAllocation(WEEK, 'prj-a', 400)).toBe(true)
    expect(week()).toEqual([{ projectId: 'prj-a', hc: 400, note: 'Workshop' }])
    expect(setWeekAllocation(WEEK, 'prj-a', 400)).toBe(false)
    expect(setWeekAllocation(WEEK, 'prj-a', 0)).toBe(true)
    expect(getData().weekAllocations).not.toHaveProperty(WEEK)
    undo()
    expect(week()).toEqual([{ projectId: 'prj-a', hc: 400, note: 'Workshop' }])
  })

  it('rejects a date that is not a segment start and unknown projects', () => {
    expect(() => setWeekAllocation('2026-11-10', 'prj-a', 100)).toThrow('segment')
    expect(() => setWeekAllocation(WEEK, 'nope', 100)).toThrow('Unknown project')
    expect(() => setWeekAllocation(WEEK, 'prj-a', 12.5)).toThrow()
    // 1 Dec 2026 is a Tuesday but the first day of a month: a segment start.
    expect(setWeekAllocation('2026-12-01', 'prj-a', 100)).toBe(true)
  })

  it('clears a segment and fills its rest', () => {
    setWeekAllocation(WEEK, 'prj-b', 500)
    expect(clearWeekAllocations(WEEK)).toBe(true)
    expect(week()).toBeUndefined()
    // 16 h worked, 1 h on a day: 15 h rest.
    expect(fillWeekRemaining(WEEK, 'prj-b')).toBe(1500)
    expect(week()).toEqual([{ projectId: 'prj-b', hc: 1500 }])
    expect(fillWeekRemaining(WEEK, 'prj-b')).toBe(0)
  })

  it('fills a day only with what the week-level hours leave open', () => {
    setWeekAllocation(WEEK, 'prj-b', 1200)
    // 12 h cover Monday first (no own project hours), then 4 of Tuesday's 7 h.
    expect(fillRemaining('2026-11-09', 'prj-a')).toBe(0)
    expect(fillRemaining('2026-11-10', 'prj-a')).toBe(300)
    expect(fillRemaining('2026-11-10', 'prj-a')).toBe(0)
  })

  it('caps "fill the rest" of a day by the segment rest', () => {
    // Tuesday is 2 h over by its own hours: Monday has 8 h open, the segment only 6 h.
    setAllocation('2026-11-10', 'prj-a', 1000)
    expect(fillRemaining('2026-11-09', 'prj-a')).toBe(600)
    expect(fillRemaining('2026-11-09', 'prj-a')).toBe(0)
  })

  it('refuses to delete a project used by week-level hours', () => {
    // prj-b has no day hours, only the week-level hours of 2 Nov.
    expect(deleteProject('prj-b')).toBe(false)
  })
})
