import { describe, expect, it } from 'vitest'
import { planSapBookings } from '@shared/importers'
import { fileInput, sapData, TODAY, workDays } from '@shared/importers/sapBookings/sapTestData'
import {
  allUnknown,
  existingSummary,
  noWorkedCount,
  overPeriods,
  periodOrder,
  periodState,
  projectCounts,
  showCompactList,
  unknownChoiceOfAll
} from './sapBookingsMany'

/** The many-files view of the SAP bookings import. Fictitious receivers only. */

const week = (w: number) => ({ kind: 'week' as const, year: 2026, week: w })
const rows = [
  { code: 'AG100100.010', hours: '10' },
  { code: 'AG100940.001', hours: '2' }
]

function plan(weeks: number[]) {
  // Worked hours only in October 2026 (weeks 40-44); September is empty.
  const data = workDays({ ...sapData(), days: {} }, '2026-10-01', '2026-10-31')
  const files = weeks.map((w) =>
    fileInput(rows, week(w), 'replace', `Stunden_KW${w}_18229${w}00.txt`)
  )
  return planSapBookings(data, { files, unknown: {} }, TODAY)
}

describe('many SAP bookings files', () => {
  it('shows the compact list for more than three periods', () => {
    expect(showCompactList(plan([41, 42, 43]))).toBe(false)
    expect(showCompactList(plan([41, 42, 43, 44]))).toBe(true)
  })

  it('says per period: ok, no worked hours yet, over', () => {
    const p = plan([42, 36, 37])
    expect(p.files.map(periodState)).toEqual(['ok', 'noWorked', 'noWorked'])
    expect(noWorkedCount(p)).toBe(2)
    // Without worked hours nothing is listed as "over".
    expect(overPeriods(p)).toEqual([])
    expect(periodOrder(p.files).map((f) => f.period)).toEqual([week(36), week(37), week(42)])
  })

  it('a period imported before and kept says "already imported"', () => {
    const p = plan([42])
    expect(periodState({ ...p.files[0], skipped: true, importedHc: 0 })).toBe('skipped')
  })

  it('counts new and known projects and the receivers TimeLedger does not know', () => {
    const p = plan([42, 43])
    expect(projectCounts(p.files[0])).toEqual({ fresh: 1, known: 1 })
    expect(allUnknown(p)).toMatchObject([{ key: 'AG100940.001', hc: 400 }])
    expect(unknownChoiceOfAll(allUnknown(p))).toBe('create')
    expect(existingSummary(p)).toEqual({ periods: 0, hc: 0 })
  })
})
