import { describe, expect, it } from 'vitest'
import { bookedIndex } from '../../booking/booked'
import { periodTakeBackIds, takeBackRecords } from '../../booking/takeBack'
import { applySapBookingsPlan } from './apply'
import { monthEdges } from './edges'
import { planSapBookings } from './plan'
import { fileInput, sapData, TODAY } from './sapTestData'
import type { SapPeriod } from './types'

/**
 * At the switch from weekly to monthly booking a week file reaches into the
 * month file's period (fictitious: KW 40 2026 = 28 Sep - 4 Oct next to
 * October 2026). The week keeps its days, the month covers the rest.
 */

const NOW = '2026-11-23T10:00:00'
const WEEK40: SapPeriod = { kind: 'week', year: 2026, week: 40 }
const WEEK42: SapPeriod = { kind: 'week', year: 2026, week: 42 }
const OCTOBER: SapPeriod = { kind: 'month', year: 2026, month: 10 }
const SEPTEMBER: SapPeriod = { kind: 'month', year: 2026, month: 9 }

const week = fileInput(
  [{ code: 'AG100100.010', hours: '30' }],
  WEEK40,
  'replace',
  'Stunden_2026-09_KW40_123456789.txt'
)
const month = fileInput(
  [{ code: 'AF100300.3.00.07', hours: '120' }],
  OCTOBER,
  'replace',
  'Stunden_2026-10_123456900.txt'
)

describe('a week at the edge of a month', () => {
  it('leaves the week its days and gives the month the rest', () => {
    const [m] = monthEdges([
      { file: 'm', period: OCTOBER },
      { file: 'w', period: WEEK40 }
    ])
    expect(m).toMatchObject({
      range: { from: '2026-10-05', to: '2026-10-31' },
      weeks: [
        { file: 'w', week: 40, days: { from: '2026-10-01', to: '2026-10-04' }, edge: 'start' }
      ]
    })
    expect(m!.segments[0]!.range.from).toBe('2026-10-05')
    // The same week at September's end; a week inside the month is no edge.
    const [s, , inside] = monthEdges([
      { file: 's', period: SEPTEMBER },
      { file: 'w', period: WEEK40 },
      { file: 'i', period: { kind: 'week', year: 2026, week: 38 } }
    ])
    expect(s).toMatchObject({
      range: { from: '2026-09-01', to: '2026-09-27' },
      weeks: [{ days: { from: '2026-09-28', to: '2026-09-30' }, edge: 'end' }]
    })
    expect(inside).toBeNull()
  })

  it('takes both over: the month spreads its hours over its remaining days', () => {
    const plan = planSapBookings(sapData(), { files: [month, week], unknown: {} }, TODAY)
    expect(plan.ready).toBe(true)
    const [m, w] = plan.files
    expect(m!.overlapsWith).toBeUndefined()
    expect(w!.overlapsWith).toBeUndefined()
    expect(m!.range).toEqual({ from: '2026-10-05', to: '2026-10-31' })
    expect(m!.segments.every((seg) => seg.range.from >= '2026-10-05')).toBe(true)
    expect(m!.edgeWeeks).toHaveLength(1)
    expect(m!.rows[0]!.perSegmentHc.reduce((a, b) => a + b, 0)).toBe(12000)
    expect(w!.range).toEqual({ from: '2026-09-28', to: '2026-10-04' })
  })

  it('books the month for its remaining days; taking back one leaves the other', () => {
    const plan = planSapBookings(sapData(), { files: [month, week], unknown: {} }, TODAY)
    const after = applySapBookingsPlan(sapData(), plan, { markBooked: true, nowIso: NOW })
    const records = after.bookings.records
    expect(records).toHaveLength(2)
    const monthRecord = records.find((r) => r.documentNo === '123456900')!
    const weekRecord = records.find((r) => r.documentNo === '123456789')!
    expect(monthRecord).toMatchObject({ from: '2026-10-05', to: '2026-10-31' })
    expect(monthRecord.periodLabel).toContain('2026')
    expect(weekRecord).toMatchObject({ from: '2026-09-28', to: '2026-10-04' })
    // The week part 1-4 Oct holds only the week's hours.
    const index = bookedIndex(after.bookings)
    const oct1 = [...index].filter(([k]) => k.startsWith('2026-10-01'))
    expect(oct1.reduce((s, [, hc]) => s + hc, 0)).toBeGreaterThan(0)
    expect(oct1.every(([k]) => !k.includes('prj-cool'))).toBe(true)
    // "Take back all of this period" of the month leaves the week booked.
    expect(periodTakeBackIds(records, monthRecord)).toEqual([monthRecord.id])
    const { records: left } = takeBackRecords(records, [monthRecord.id])
    expect(left.map((r) => r.id)).toEqual([weekRecord.id])
  })

  it('importing both again replaces the earlier import instead of correcting it', () => {
    const plan = planSapBookings(sapData(), { files: [month, week], unknown: {} }, TODAY)
    const once = applySapBookingsPlan(sapData(), plan, { markBooked: true, nowIso: NOW })
    const again = planSapBookings(once, { files: [month, week], unknown: {} }, TODAY)
    expect(again.files.every((f) => f.earlierImports.length === 1)).toBe(true)
    const twice = applySapBookingsPlan(once, again, { markBooked: true, nowIso: NOW })
    expect(twice.bookings.records).toHaveLength(2)
  })

  it('still refuses a week inside the month next to an edge week', () => {
    const inside = fileInput([{ code: 'AG100100.010', hours: '4' }], WEEK42, 'replace', 'KW42.txt')
    const plan = planSapBookings(sapData(), { files: [month, week, inside], unknown: {} }, TODAY)
    expect(plan.files[2]!.overlapsWith).toBe(month.parsed.file)
    expect(plan.ready).toBe(false)
  })
})
