import { beforeEach, describe, expect, it } from 'vitest'
import { weekSegmentOf } from '@shared/calendar'
import { dayEntry, iv, withDays } from '@shared/demo'
import { getData, undo } from '@renderer/data'
import { setupStore } from '@renderer/data/testSetup'
import { clearProjectRow, clearWeek, fillEveryDay } from './weekEdits'

// Week 40 of 2026 is split: 28 - 30 Sep belong to September, 1 - 4 Oct to
// October. The October card also shows the September days, but its bulk
// edits must never touch them (September may already be booked).
const OCTOBER = weekSegmentOf('2026-10-01')
const day = (date: string) => getData().days['2026']?.[date]
const hoursOn = (date: string, projectId: string) =>
  day(date)?.allocations.find((a) => a.projectId === projectId)?.hc ?? 0

beforeEach(() => {
  setupStore((data) => {
    withDays(data, [
      dayEntry('2026-09-30', [iv('08:00', '12:00')], {
        allocations: [{ projectId: 'prj-a', hc: 100 }]
      }),
      dayEntry('2026-10-01', [iv('08:00', '12:00')], {
        allocations: [{ projectId: 'prj-a', hc: 100 }]
      }),
      dayEntry('2026-10-02', [iv('08:00', '12:00')])
    ])
    data.weekAllocations = {
      '2026-09-28': [{ projectId: 'prj-a', hc: 200 }],
      '2026-10-01': [{ projectId: 'prj-a', hc: 100 }]
    }
  })
})

describe("bulk edits of a split week touch only this month's days", () => {
  it('fill the rest of every day', () => {
    fillEveryDay(OCTOBER, 'prj-b')
    // October's part: 8 h worked, 2 h on prj-a = rest 6 h. The 1 h week-level hours
    // cover 2 Oct first (no own hours): 3 h open on 1 Oct, 3 h on 2 Oct.
    expect(hoursOn('2026-10-01', 'prj-b')).toBe(300)
    expect(hoursOn('2026-10-02', 'prj-b')).toBe(300)
    expect(hoursOn('2026-09-30', 'prj-b')).toBe(0)
    undo()
    expect(hoursOn('2026-10-01', 'prj-b')).toBe(0)
  })

  it('fill the rest of every day fills what each day shows before the fill', () => {
    // 1 and 2 Oct: 4 h worked each, no own project hours; 4 h week-level hours
    // cover half of each, so each shows 2 h open. Filled one after the other,
    // 1 Oct would get own hours and the week would then cover 2 Oct alone.
    setupStore((data) => {
      withDays(data, [
        dayEntry('2026-10-01', [iv('08:00', '12:00')]),
        dayEntry('2026-10-02', [iv('08:00', '12:00')])
      ])
      data.weekAllocations = { '2026-10-01': [{ projectId: 'prj-a', hc: 400 }] }
    })
    fillEveryDay(OCTOBER, 'prj-b')
    expect(hoursOn('2026-10-01', 'prj-b')).toBe(200)
    expect(hoursOn('2026-10-02', 'prj-b')).toBe(200)
  })

  it('clear row', () => {
    clearProjectRow(OCTOBER, 'prj-a')
    expect(hoursOn('2026-10-01', 'prj-a')).toBe(0)
    expect(getData().weekAllocations['2026-10-01']).toBeUndefined()
    // September's day and week-level hours stay.
    expect(hoursOn('2026-09-30', 'prj-a')).toBe(100)
    expect(getData().weekAllocations['2026-09-28']).toEqual([{ projectId: 'prj-a', hc: 200 }])
  })

  it('clear all allocations of the week', () => {
    clearWeek(OCTOBER)
    expect(day('2026-10-01')?.allocations).toEqual([])
    expect(getData().weekAllocations['2026-10-01']).toBeUndefined()
    expect(hoursOn('2026-09-30', 'prj-a')).toBe(100)
    expect(getData().weekAllocations['2026-09-28']).toHaveLength(1)
    undo()
    expect(hoursOn('2026-10-01', 'prj-a')).toBe(100)
  })
})
