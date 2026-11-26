import { describe, expect, it } from 'vitest'
import { testData, testProject } from '../demo/fixtures'
import type { BookedItem, BookingRecord } from '../types'
import { bookedIndex, bookedOnDate } from './booked'
import { createCorrectionRecord } from './correction'
import { correctionLinks, dependentCorrections } from './links'
import { periodForMonth } from './period'
import { repairBookingRecords } from './repair'
import { bookedInRange, periodTakeBackIds, takeBackRecords } from './takeBack'

/** Corrections that know what they correct, taking back, the repair of old twins. Fictitious data. */

const OCT = { from: '2026-10-01', to: '2026-10-31' }

function rec(
  id: string,
  createdAt: string,
  items: BookedItem[],
  extra: Partial<BookingRecord> = {}
): BookingRecord {
  const lines = [...new Set(items.map((i) => i.projectId))].map((projectId) => ({
    projectId,
    name: projectId,
    sendingCostCenter: '',
    activityType: '',
    receiver: '',
    hc: items.filter((i) => i.projectId === projectId).reduce((s, i) => s + i.hc, 0),
    unit: 'h',
    personnelNo: '',
    text: ''
  }))
  return { id, createdAt, ...OCT, periodLabel: 'Oktober 2026', lines, items, ...extra }
}

const week = (date: string, projectId: string, hc: number): BookedItem => ({
  date,
  projectId,
  hc,
  scope: 'week'
})
const A_ITEMS = [week('2026-10-05', 'a', 1000), week('2026-10-12', 'b', 500)]
const negate = (items: BookedItem[]) => items.map((i) => ({ ...i, hc: -i.hc }))
const ids = (records: BookingRecord[]) => records.map((r) => r.id)

/** The owner's case before this fix: import A, import again -> correction C (= -A) and B, same second. */
function twins(): BookingRecord[] {
  return [
    rec('A', '2026-11-20T10:00:00', A_ITEMS, { documentNo: '123456789' }),
    rec('C', '2026-11-25T09:00:00', negate(A_ITEMS)),
    rec('B', '2026-11-25T09:00:00', A_ITEMS, { documentNo: '123456789' })
  ]
}

describe('correction links', () => {
  it('a correction names the records it lowers', () => {
    const data = testData('2026-11-26')
    data.projects.projects = [testProject('a'), testProject('b')]
    data.bookings.records = [
      rec('H', '2026-10-31T16:00:00', [{ date: '2026-10-05', projectId: 'a', hc: 800 }]),
      rec('X', '2026-10-31T16:00:00', [{ date: '2026-10-06', projectId: 'a', hc: 800 }])
    ]
    const diff = { date: '2026-10-05', projectId: 'a', bookedHc: 800, currentHc: 600, diffHc: 200 }
    const c = createCorrectionRecord(data, periodForMonth('2026-10-01'), [diff], 'now')!
    expect(c.corrects).toEqual(['H'])
  })

  it('older corrections without links: only records created strictly before them', () => {
    const records = twins()
    expect(correctionLinks(records, records[1])).toEqual(['A'])
    // The bug: B (same second as C) used to take C with it.
    expect(dependentCorrections(records, 'B')).toEqual([])
    expect(dependentCorrections(records, 'A')).toEqual(['C'])
  })
})

describe('takeBackRecords', () => {
  it('taking back the new import leaves nothing booked (the old one stays cancelled)', () => {
    const { records, removed } = takeBackRecords(twins(), ['B'])
    expect(removed).toEqual(['B'])
    expect(bookedInRange(records, OCT).hc).toBe(0)
  })

  it('taking back the old import takes its correction with it; the new one stays booked', () => {
    const { records, removed } = takeBackRecords(twins(), ['A'])
    expect(removed).toEqual(['A', 'C'])
    expect(ids(records)).toEqual(['B'])
  })

  it('reduces a correction that also corrects records that stay', () => {
    const h1 = [{ date: '2026-10-05', projectId: 'a', hc: 400 }]
    const h2 = [{ date: '2026-10-05', projectId: 'a', hc: 300 }]
    const records = [
      rec('H1', '2026-10-10T10:00:00', h1),
      rec('H2', '2026-10-20T10:00:00', h2),
      rec('C', '2026-11-01T10:00:00', [{ date: '2026-10-05', projectId: 'a', hc: -700 }], {
        corrects: ['H1', 'H2']
      }),
      rec('B', '2026-11-01T10:00:00', [week('2026-10-05', 'a', 700)])
    ]
    const before = bookedIndex({ records })
    const result = takeBackRecords(records, ['H1'])
    expect(result.reduced).toEqual(['C'])
    const c = result.records.find((r) => r.id === 'C')!
    expect(c.items).toEqual([{ date: '2026-10-05', projectId: 'a', hc: -300 }])
    expect(c.lines[0].hc).toBe(-300)
    expect(c.corrects).toEqual(['H2'])
    // What counts as booked does not change: H1 was already corrected.
    expect(bookedIndex({ records: result.records })).toEqual(before)
    expect(bookedOnDate(bookedIndex({ records: result.records }), '2026-10-05').size).toBe(0)
  })

  it('all bookings of a period: every record inside it, corrections that correct only those', () => {
    const records = [
      rec('H', '2026-10-31T16:00:00', [{ date: '2026-10-05', projectId: 'a', hc: 800 }]),
      rec('C', '2026-11-25T09:00:00', [{ date: '2026-10-05', projectId: 'a', hc: -800 }], {
        corrects: ['H']
      }),
      rec('B', '2026-11-25T09:00:00', A_ITEMS),
      rec('W', '2026-10-12T09:00:00', [{ date: '2026-10-07', projectId: 'b', hc: 100 }], {
        from: '2026-10-05',
        to: '2026-10-11'
      }),
      rec('S', '2026-10-02T09:00:00', [{ date: '2026-09-30', projectId: 'b', hc: 100 }], {
        from: '2026-09-01',
        to: '2026-09-30'
      })
    ]
    const single = takeBackRecords(records, ['B'])
    expect(bookedInRange(single.records, OCT)).toEqual({ hc: 100, records: 1 })
    const all = periodTakeBackIds(records, records[2])
    expect(all).toEqual(['B', 'H', 'W', 'C'])
    const after = takeBackRecords(records, all).records
    expect(ids(after)).toEqual(['S'])
    expect(bookedInRange(after, OCT).hc).toBe(0)
  })
})

describe('repairBookingRecords', () => {
  it('removes a record and the older-style correction that exactly cancels it', () => {
    const repaired = repairBookingRecords(twins())
    expect(ids(repaired)).toEqual(['B'])
    expect(bookedIndex({ records: repaired })).toEqual(bookedIndex({ records: twins() }))
    // Repeating it changes nothing.
    expect(ids(repairBookingRecords(repaired))).toEqual(['B'])
  })

  it('pairs each correction with the latest matching record before it', () => {
    const three = [
      ...twins(),
      rec('C2', '2026-11-26T09:00:00', negate(A_ITEMS)),
      rec('B2', '2026-11-26T09:00:00', A_ITEMS)
    ]
    expect(ids(repairBookingRecords(three))).toEqual(['B2'])
  })

  it('leaves every other correction alone', () => {
    const records = [
      rec('A', '2026-11-20T10:00:00', A_ITEMS),
      // Only part of A.
      rec('P', '2026-11-21T10:00:00', [week('2026-10-05', 'a', -400)]),
      // Exactly A, but linked (written by the new code).
      rec('L', '2026-11-22T10:00:00', negate(A_ITEMS), { corrects: ['A'] }),
      // Exactly A, but another period.
      rec('O', '2026-11-23T10:00:00', negate(A_ITEMS), { from: '2026-10-05', to: '2026-10-11' }),
      // Exactly A, but created before it.
      rec('E', '2026-11-19T10:00:00', negate(A_ITEMS))
    ]
    expect(ids(repairBookingRecords(records))).toEqual(['A', 'P', 'L', 'O', 'E'])
  })
})
