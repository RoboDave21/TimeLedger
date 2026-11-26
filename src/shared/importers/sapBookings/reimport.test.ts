import { describe, expect, it } from 'vitest'
import { buildBooking, createBookingRecord } from '../../booking/aggregate'
import { bookedIndex } from '../../booking/booked'
import { periodForMonth } from '../../booking/period'
import { bookedInRange, takeBackRecords } from '../../booking/takeBack'
import type { AppData } from '../../types'
import { applySapBookingsPlan } from './apply'
import { planSapBookings } from './plan'
import { fileInput, OCTOBER, sapData, TODAY } from './sapTestData'
import type { SapBookingsFileInput, SapExistingMode } from './types'

/** Importing the same SAP booking again (fictitious receivers and document numbers). */

const OCT = { from: '2026-10-01', to: '2026-10-31' }
const ROWS = [
  { code: 'AG100100.010', hours: '18,75' },
  { code: 'AF100300.3.00.07', hours: '7' }
]
const FILE = 'SAP_gebuchte_Stunden_2026-10_123456789.TXT'

const file = (mode: SapExistingMode = 'replace', name = FILE, rows = ROWS) =>
  fileInput(rows, OCTOBER, mode, name)

function run(data: AppData, files: SapBookingsFileInput[], nowIso: string, markBooked = true) {
  const plan = planSapBookings(data, { files, unknown: {} }, TODAY)
  return { plan, after: applySapBookingsPlan(data, plan, { markBooked, nowIso }) }
}

const total = (data: AppData) =>
  Object.values(data.weekAllocations)
    .flat()
    .reduce((s, a) => s + a.hc, 0)

describe('importing the same SAP booking again', () => {
  const first = run(sapData(), [file()], '2026-11-20T10:00:00').after

  it('recognises the earlier import by its document number', () => {
    const { plan } = run(first, [file()], '2026-11-25T09:00:00')
    expect(plan.files[0].earlierImports).toEqual([first.bookings.records[0].id])
    expect(plan.files[0].skipped).toBe(false)
  })

  it('without document numbers: by the same dates and hours', () => {
    const plain = run(sapData(), [file('replace', 'Buchungen_2026-10.TXT')], 'T1').after
    const again = run(plain, [file('replace', 'Buchungen_2026-10.TXT')], 'T2').plan
    expect(again.files[0].earlierImports).toHaveLength(1)
    const other = [{ code: 'AG100100.010', hours: '18' }, ROWS[1]]
    const changed = run(plain, [file('replace', 'Buchungen_2026-10.TXT', other)], 'T2').plan
    expect(changed.files[0].earlierImports).toEqual([])
  })

  it('another document number is no re-import', () => {
    const { plan } = run(first, [file('replace', 'SAP_2026-10_123456790.TXT')], 'T2')
    expect(plan.files[0].earlierImports).toEqual([])
  })

  it('Replace: the earlier record is replaced, no correction is written', () => {
    const { after } = run(first, [file()], '2026-11-25T09:00:00')
    expect(after.bookings.records).toHaveLength(1)
    expect(after.bookings.records[0]).toMatchObject({
      createdAt: '2026-11-25T09:00:00',
      documentNo: '123456789'
    })
    expect(total(after)).toBe(2575)
    // Taking it back leaves October not booked at all.
    const back = takeBackRecords(after.bookings.records, [after.bookings.records[0].id])
    expect(bookedInRange(back.records, OCT).hc).toBe(0)
  })

  it('Keep: the period is skipped, nothing counts twice', () => {
    const plan = planSapBookings(first, { files: [file('keep')], unknown: {} }, TODAY)
    expect(plan.files[0].skipped).toBe(true)
    expect(plan.importedHc).toBe(0)
    expect(plan.ready).toBe(false)
    // Next to a new period: only that one is taken over.
    const september = fileInput(
      [{ code: 'AG100100.010', hours: '5' }],
      { kind: 'month', year: 2026, month: 9 },
      'keep',
      'SAP_2026-09_123456700.TXT'
    )
    const { after } = run(first, [file('keep'), september], '2026-11-25T09:00:00')
    expect(total(after)).toBe(2575 + 500)
    expect(after.bookings.records.map((r) => r.from)).toEqual(['2026-10-01', '2026-09-01'])
  })

  it('hours booked by hand are still taken back by a correction that names them', () => {
    const data = sapData()
    const day = data.days['2026']['2026-10-20']
    data.days['2026']['2026-10-20'] = { ...day, allocations: [{ projectId: 'prj-pump', hc: 300 }] }
    const preview = buildBooking(data, periodForMonth('2026-10-01'), { onlyUnbooked: true }, TODAY)
    const hand = createBookingRecord(preview, '2026-11-01T09:00:00')
    data.bookings.records.push(hand)
    const { plan, after } = run(data, [file()], '2026-11-25T09:00:00')
    expect(plan.files[0].earlierImports).toEqual([])
    const [, correction, booked] = after.bookings.records
    expect(correction.corrects).toEqual([hand.id])
    expect(correction.items.every((i) => i.hc < 0)).toBe(true)
    // Taking back the new record leaves the hand booking cancelled: nothing booked.
    const back = takeBackRecords(after.bookings.records, [booked.id])
    expect(back.removed).toEqual([booked.id])
    expect(bookedInRange(back.records, OCT).hc).toBe(0)
    // Taking back the hand booking takes its correction with it; SAP's hours stay booked.
    const handBack = takeBackRecords(after.bookings.records, [hand.id])
    expect(handBack.removed).toEqual([hand.id, correction.id])
    expect(bookedIndex({ records: handBack.records })).toEqual(bookedIndex({ records: [booked] }))
  })
})
