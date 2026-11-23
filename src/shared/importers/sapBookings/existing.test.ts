import { describe, expect, it } from 'vitest'
import type { AppData, Hc, IsoDate } from '../../types'
import { planSapBookings } from './plan'
import { spreadHc } from './spread'
import { fileInput, OCTOBER, sapData, TODAY } from './sapTestData'
import type { SapBookingsFileInput } from './types'

/** What "the period" is for a month and a week, replace vs keep, several files. Fictitious data only. */

const sum = (list: number[]) => list.reduce((s, v) => s + v, 0)

function plan(data: AppData, files: SapBookingsFileInput[], unknown = {}) {
  return planSapBookings(data, { files, unknown }, TODAY)
}

function setDay(data: AppData, date: IsoDate, projectId: string, hc: Hc): void {
  const year = date.slice(0, 4)
  const entry = data.days[year]?.[date] ?? { date, intervals: [], allocations: [] }
  data.days[year] = {
    ...data.days[year],
    [date]: { ...entry, allocations: [...entry.allocations, { projectId, hc }] }
  }
}

describe('planSapBookings: hours already there', () => {
  function withExisting(): AppData {
    const data = sapData()
    setDay(data, '2026-09-30', 'prj-meet', 100) // other month's part of KW 40
    setDay(data, '2026-10-01', 'prj-meet', 200)
    setDay(data, '2026-10-20', 'prj-pump', 300)
    setDay(data, '2026-11-02', 'prj-meet', 400)
    data.weekAllocations['2026-09-28'] = [{ projectId: 'prj-meet', hc: 50 }]
    data.weekAllocations['2026-10-01'] = [{ projectId: 'prj-train', hc: 60 }]
    data.weekAllocations['2026-10-26'] = [
      { projectId: 'prj-cool', subPositionId: 'sub-cool-design', hc: 70 }
    ]
    return data
  }

  it('counts exactly the month: its days and the week parts starting in it', () => {
    const rows = [{ code: 'AG100100.010', hours: '10' }]
    const replace = plan(withExisting(), [fileInput(rows)]).files[0]
    expect(replace.existingHc).toBe(200 + 300 + 60 + 70)
    expect(replace.removedHc).toBe(630)
    expect(replace.existing.map((r) => [r.key, r.perSegmentHc])).toEqual([
      ['prj-meet', [200, 0, 0, 0, 0]],
      ['prj-pump', [0, 0, 0, 300, 0]],
      ['prj-train', [60, 0, 0, 0, 0]],
      ['prj-cool/sub-cool-design', [0, 0, 0, 0, 70]]
    ])
    expect(sum(replace.onProjectsHc)).toBe(1000)

    const keep = plan(withExisting(), [fileInput(rows, OCTOBER, 'keep')]).files[0]
    expect(keep.removedHc).toBe(0)
    expect(sum(keep.onProjectsHc)).toBe(1000 + 630)
  })

  it('counts exactly the week: its seven days and its one or two parts', () => {
    const week = { kind: 'week', year: 2026, week: 40 } as const
    const f = plan(withExisting(), [fileInput([{ code: 'AG100100.010', hours: '10' }], week)])
      .files[0]
    expect(f.range).toEqual({ from: '2026-09-28', to: '2026-10-04' })
    expect(f.segments.map((s) => s.range.from)).toEqual(['2026-09-28', '2026-10-01'])
    expect(f.existingHc).toBe(100 + 200 + 50 + 60)
    expect(sum(f.rows[0].perSegmentHc)).toBe(1000)
    // Mon-Wed in September (3 days), Thu-Fri in October (2 days), by their worked hours.
    expect(f.rows[0].perSegmentHc).toEqual(spreadHc(1000, f.istHc))
    expect(f.rows[0].perSegmentHc[0]).toBeGreaterThan(f.rows[0].perSegmentHc[1])
  })

  it('needs a period for every file and no two files on the same days', () => {
    const rows = [{ code: 'AG100100.010', hours: '10' }]
    expect(plan(sapData(), [fileInput(rows, null)]).ready).toBe(false)
    const both = plan(sapData(), [
      fileInput(rows, OCTOBER, 'replace', 'a.TXT'),
      fileInput(rows, { kind: 'week', year: 2026, week: 44 }, 'replace', 'b.TXT')
    ])
    expect(both.files[1].overlapsWith).toBe('a.TXT')
    expect(both.ready).toBe(false)
    const apart = plan(sapData(), [
      fileInput(rows, OCTOBER, 'replace', 'a.TXT'),
      fileInput(rows, { kind: 'month', year: 2026, month: 9 }, 'replace', 'b.TXT')
    ])
    expect(apart.ready).toBe(true)
    expect(apart.importedHc).toBe(2000)
  })
})
