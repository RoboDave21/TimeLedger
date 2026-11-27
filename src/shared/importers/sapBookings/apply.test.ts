import { describe, expect, it } from 'vitest'
import { bookedIndex, bookedOnDate, weekLevelBookingStatus } from '../../booking/booked'
import { buildBooking, createBookingRecord } from '../../booking/aggregate'
import { periodForMonth } from '../../booking/period'
import { getWeekAllocations } from '../../rules/context'
import type { AppData } from '../../types'
import { applySapBookingsPlan } from './apply'
import { planSapBookings } from './plan'
import { fileInput, OCTOBER, sapData, TODAY } from './sapTestData'
import type { SapBookingsFileInput, SapUnknownChoice } from './types'

/** Fictitious receivers and numbers only. */

const NOW = '2026-11-23T10:00:00'
const OCT_STARTS = ['2026-10-01', '2026-10-05', '2026-10-12', '2026-10-19', '2026-10-26']

function run(
  data: AppData,
  files: SapBookingsFileInput[],
  options: { markBooked?: boolean; unknown?: Record<string, SapUnknownChoice> } = {}
) {
  const plan = planSapBookings(data, { files, unknown: options.unknown ?? {} }, TODAY)
  return {
    plan,
    after: applySapBookingsPlan(data, plan, { markBooked: options.markBooked ?? true, nowIso: NOW })
  }
}

/** Week-level hours of a target key over October's parts. */
function weekHours(data: AppData, key: string): number[] {
  return OCT_STARTS.map((d) =>
    getWeekAllocations(data, d)
      .filter((a) => (a.subPositionId ? `${a.projectId}/${a.subPositionId}` : a.projectId) === key)
      .reduce((s, a) => s + a.hc, 0)
  )
}

function withOctoberHours(): AppData {
  const data = sapData()
  const day = (date: string, projectId: string, hc: number) => {
    const entry = data.days['2026'][date]
    data.days['2026'][date] = { ...entry, allocations: [...entry.allocations, { projectId, hc }] }
  }
  day('2026-09-30', 'prj-meet', 100)
  day('2026-10-01', 'prj-meet', 200)
  day('2026-10-20', 'prj-pump', 300)
  data.weekAllocations['2026-09-28'] = [{ projectId: 'prj-meet', hc: 50 }]
  data.weekAllocations['2026-10-05'] = [{ projectId: 'prj-pump', hc: 60 }]
  return data
}

const ROWS = [
  { code: 'AG100100.010', hours: '18,75' },
  { code: 'AF100300.3.00.07', hours: '7' }
]

describe('applySapBookingsPlan', () => {
  it("replaces the month's project hours with SAP's, as week-level hours", () => {
    const { plan, after } = run(withOctoberHours(), [fileInput(ROWS)])
    expect(after.days['2026']['2026-10-01'].allocations).toEqual([])
    expect(after.days['2026']['2026-10-20'].allocations).toEqual([])
    // The other month's part of a split week stays.
    expect(after.days['2026']['2026-09-30'].allocations).toEqual([
      { projectId: 'prj-meet', hc: 100 }
    ])
    expect(after.weekAllocations['2026-09-28']).toEqual([{ projectId: 'prj-meet', hc: 50 }])
    const pump = weekHours(after, 'prj-pump')
    expect(pump).toEqual(plan.files[0].rows[0].perSegmentHc)
    expect(pump.reduce((s, v) => s + v, 0)).toBe(1875)
    expect(weekHours(after, 'prj-cool/sub-cool-design').reduce((s, v) => s + v, 0)).toBe(700)
  })

  it("keeps the hours already there and adds SAP's on top", () => {
    const { plan, after } = run(withOctoberHours(), [fileInput(ROWS, OCTOBER, 'keep')])
    expect(after.days['2026']['2026-10-20'].allocations).toEqual([
      { projectId: 'prj-pump', hc: 300 }
    ])
    const spread = plan.files[0].rows[0].perSegmentHc
    expect(weekHours(after, 'prj-pump')).toEqual(spread.map((hc, i) => (i === 1 ? hc + 60 : hc)))
  })

  it('changes receivers, activates, adds sub-positions and creates projects', () => {
    const { after } = run(
      sapData(),
      [
        fileInput([
          { code: 'AG100100.010', hours: '1' },
          { code: 'MAG100200.020', hours: '1' },
          { code: 'AF100400.3.00.07', hours: '1' },
          { code: 'AF100977.3.00.09', hours: '1' },
          { code: 'AG100940.001', hours: '1' }
        ])
      ],
      {
        unknown: {
          AF100977: { create: true, name: 'Cooling tower' },
          'AG100940.001': { create: false, name: '' }
        }
      }
    )
    const byId = new Map(after.projects.projects.map((p) => [p.id, p]))
    expect(byId.get('prj-pump')!.code).toBe('AG100100.010')
    expect(byId.get('prj-filter')).toMatchObject({ code: 'MAG100200.020', status: 'active' })
    expect(byId.get('prj-hall')!.code).toBe('AF100400')
    expect(byId.get('prj-hall')!.subPositions).toMatchObject([
      { name: 'Plant design', ending: '.3.00.07' }
    ])
    const created = after.projects.projects.filter(
      (p) => !sapData().projects.projects.some((o) => o.id === p.id)
    )
    expect(created).toHaveLength(1)
    expect(created[0]).toMatchObject({ name: 'Cooling tower', code: 'AF100977', status: 'active' })
    // Only the sub-positions booked (no list defaults); an ending not in the list keeps its number.
    expect(created[0].subPositions!.map((s) => [s.name, s.ending])).toEqual([
      ['.3.00.09', '.3.00.09']
    ])
    expect(after.projects.projects.some((p) => p.code === 'AG100940.001')).toBe(false)
    const total = Object.values(after.weekAllocations)
      .flat()
      .reduce((s, a) => s + a.hc, 0)
    expect(total).toBe(400)
  })

  it('gives a new project only the sub-positions booked, named from the list', () => {
    const { after } = run(
      sapData(),
      [
        fileInput([
          { code: 'AF100988.3.00.07', hours: '1' },
          { code: 'AF100988.3.00.07', hours: '2' },
          { code: 'AF100988.3.00.09', hours: '1' }
        ])
      ],
      { unknown: { AF100988: { create: true, name: '' } } }
    )
    const created = after.projects.projects.find((p) => p.code === 'AF100988')!
    expect(created.name).toBe('')
    expect(created.subPositions!.map((s) => [s.name, s.ending])).toEqual([
      ['Plant design', '.3.00.07'],
      ['.3.00.09', '.3.00.09']
    ])
  })

  it('marks the hours as booked so the SAP Booking screen has nothing open', () => {
    const { after } = run(withOctoberHours(), [fileInput(ROWS)])
    const index = bookedIndex(after.bookings)
    for (const start of OCT_STARTS)
      expect(weekLevelBookingStatus(start, getWeekAllocations(after, start), index)).toBe('booked')
    const booking = buildBooking(after, periodForMonth('2026-10-01'), { onlyUnbooked: true }, TODAY)
    expect(booking.lines).toEqual([])
    expect(after.bookings.records).toHaveLength(1)
    expect(after.bookings.records[0]).toMatchObject({ from: '2026-10-01', to: '2026-10-31' })
    expect(after.bookings.records[0].lines.map((l) => [l.receiver, l.hc])).toEqual([
      ['AG100100.010', 1875],
      ['AF100300.3.00.07', 700]
    ])
  })

  it('takes back what was booked before in the period when replacing', () => {
    const data = withOctoberHours()
    const before = buildBooking(data, periodForMonth('2026-10-01'), { onlyUnbooked: false }, TODAY)
    data.bookings.records.push(createBookingRecord(before, '2026-11-01T09:00:00'))
    const { after } = run(data, [fileInput(ROWS)])
    expect(after.bookings.records).toHaveLength(3)
    const correction = after.bookings.records[1]
    expect(correction.items.every((i) => i.hc < 0)).toBe(true)
    const index = bookedIndex(after.bookings)
    expect(bookedOnDate(index, '2026-10-20').size).toBe(0)
    expect(bookedOnDate(index, '2026-10-05', 'week').get('prj-pump')).toBe(
      weekHours(after, 'prj-pump')[1]
    )
    const booking = buildBooking(after, periodForMonth('2026-10-01'), { onlyUnbooked: true }, TODAY)
    expect(booking.lines).toEqual([])
    expect(booking.warnings.filter((w) => w.kind === 'bookedMoreThanAllocated')).toEqual([])
  })

  it('writes no booking record when "mark as booked" is off', () => {
    const { after } = run(withOctoberHours(), [fileInput(ROWS)], { markBooked: false })
    expect(after.bookings.records).toEqual([])
  })

  it('takes several files over in one change and refuses a plan that is not ready', () => {
    const { after } = run(sapData(), [
      fileInput(
        [{ code: 'AG100100.010', hours: '5' }],
        { kind: 'month', year: 2026, month: 9 },
        'replace',
        'sep.TXT'
      ),
      fileInput([{ code: 'AG100100.010', hours: '7' }], OCTOBER, 'replace', 'oct.TXT')
    ])
    expect(after.bookings.records.map((r) => r.from)).toEqual(['2026-09-01', '2026-10-01'])
    const plan = planSapBookings(sapData(), { files: [fileInput(ROWS, null)], unknown: {} }, TODAY)
    expect(() => applySapBookingsPlan(sapData(), plan, { markBooked: true, nowIso: NOW })).toThrow()
  })
})
