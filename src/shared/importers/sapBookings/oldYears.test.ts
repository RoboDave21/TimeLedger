import { describe, expect, it } from 'vitest'
import { applySapBookingsPlan } from './apply'
import { documentNoOf, guessPeriod, periodInFileName, weekYearNear } from './guess'
import { planSapBookings } from './plan'
import { fileInput, sapData, TODAY, workDays } from './sapTestData'

/**
 * SAP bookings of old years (one file per calendar week, the SAP document
 * number at the end of the file name, sometimes two files for one week).
 * Fictitious file names, receivers and numbers only.
 */

const NOW = '2026-11-23T10:00:00'
const WEEK40 = { kind: 'week' as const, year: 2026, week: 40 }

describe('file names of old SAP bookings', () => {
  it('reads "YYYY-MM_KWnn" as the calendar week, not the month', () => {
    expect(periodInFileName('SAP_gebuchte_Stunden_2022-08_KW34_123456789.txt')).toEqual({
      kind: 'week',
      year: 2022,
      week: 34
    })
    expect(periodInFileName('SAP_gebuchte_Stunden_2024-10_123456901.txt')).toEqual({
      kind: 'month',
      year: 2024,
      month: 10
    })
  })

  it('takes the ISO year of a week filed under the neighbouring year', () => {
    // KW 1 of 2025 starts on Monday 30 Dec 2024; KW 53 of 2026 ends on 3 Jan 2027.
    expect(periodInFileName('Stunden_2024-12_KW01_123456789.txt')).toEqual({
      kind: 'week',
      year: 2025,
      week: 1
    })
    expect(periodInFileName('Stunden_2027-01_KW53_123456789.txt')).toEqual({
      kind: 'week',
      year: 2026,
      week: 53
    })
    expect(weekYearNear(2022, 8, 34)).toBe(2022)
  })

  it('finds the document number at the end of the name', () => {
    expect(documentNoOf('SAP_gebuchte_Stunden_2022-08_KW34_123456789.txt')).toBe('123456789')
    expect(documentNoOf('SAP_gebuchte_Stunden_2024-10_123456901.TXT')).toBe('123456901')
    expect(documentNoOf('Buchungen_2026-09.TXT')).toBeUndefined()
    expect(documentNoOf('Buchungen_20260930.TXT')).toBeUndefined()
    expect(documentNoOf('')).toBeUndefined()
  })

  it("lets the booking texts' week win over the name's, and says what the name said", () => {
    const guess = guessPeriod('Stunden_2022-08_KW34_123456789.txt', ['Doe: KW35 August 2022'])
    expect(guess).toEqual({
      period: { kind: 'week', year: 2022, week: 35 },
      source: 'text',
      nameSaid: { kind: 'week', year: 2022, week: 34 }
    })
    expect(guessPeriod('Stunden_2022-08_KW34_123456789.txt', ['Doe: KW34 August 2022'])).toEqual({
      period: { kind: 'week', year: 2022, week: 34 },
      source: 'fileName'
    })
  })
})

describe('several files for the same period', () => {
  const data = () => workDays(sapData(), '2026-09-28', '2026-10-04')
  const a = fileInput(
    [
      { code: 'AG100100.010', hours: '10' },
      { code: 'AG100940.001', hours: '2' }
    ],
    WEEK40,
    'replace',
    'Stunden_2026-09_KW40_123456789.txt'
  )
  const b = fileInput(
    [
      { code: 'AG100100.010', hours: '5' },
      { code: 'AF100300.3.00.07', hours: '3' }
    ],
    WEEK40,
    'replace',
    'Stunden_2026-09_KW40_123456790.txt'
  )

  it('adds their lines up per receiver as one period', () => {
    const plan = planSapBookings(data(), { files: [a, b], unknown: {} }, TODAY)
    expect(plan.ready).toBe(true)
    expect(plan.files).toHaveLength(1)
    const [week] = plan.files
    expect(week.overlapsWith).toBeUndefined()
    expect(week.sources.map((s) => s.documentNo)).toEqual(['123456789', '123456790'])
    expect(week.importedHc).toBe(2000)
    const pump = week.rows.find((r) => r.target.projectId === 'prj-pump')!
    expect(pump.totalHc).toBe(1500)
    // A week across two months: two parts.
    expect(week.segments).toHaveLength(2)
  })

  it('keeps both document numbers on the booking record', () => {
    const plan = planSapBookings(data(), { files: [a, b], unknown: {} }, TODAY)
    const after = applySapBookingsPlan(data(), plan, { markBooked: true, nowIso: NOW })
    expect(after.bookings.records).toHaveLength(1)
    expect(after.bookings.records[0].documentNo).toBe('123456789, 123456790')
    const total = Object.values(after.weekAllocations)
      .flat()
      .reduce((s, x) => s + x.hc, 0)
    expect(total).toBe(2000)
  })

  it('still refuses different periods on the same days (a week inside the month)', () => {
    const month = fileInput([{ code: 'AG100100.010', hours: '1' }], {
      kind: 'month',
      year: 2026,
      month: 10
    })
    const inside = fileInput(
      [{ code: 'AG100100.010', hours: '4' }],
      { kind: 'week', year: 2026, week: 42 },
      'replace',
      'Stunden_2026-10_KW42_123456791.txt'
    )
    const plan = planSapBookings(data(), { files: [month, inside], unknown: {} }, TODAY)
    expect(plan.files).toHaveLength(2)
    expect(plan.files[1].overlapsWith).toBe(month.parsed.file)
    expect(plan.ready).toBe(false)
  })

  it('creates unknown receivers with only their number', () => {
    const plan = planSapBookings(data(), { files: [a], unknown: {} }, TODAY)
    const after = applySapBookingsPlan(data(), plan, { markBooked: false, nowIso: NOW })
    const created = after.projects.projects.find((p) => p.code === 'AG100940.001')
    expect(created).toMatchObject({ name: '', code: 'AG100940.001', status: 'active' })
  })
})
