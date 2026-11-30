import { describe, expect, it } from 'vitest'
import { CATEGORY_IDS } from '../defaults'
import { dayEntry, iv, testData, testProject, withDays } from '../demo/fixtures'
import type { AppData, BookingLine } from '../types'
import { buildBooking, createBookingRecord } from './aggregate'
import { bookedHc, bookedIndex, dayBookingStatus } from './booked'
import {
  SAP_COLUMNS,
  bookingCell,
  bookingColumnToText,
  bookingToTsv,
  normalizeCopyColumns
} from './clipboard'
import { periodForMonth } from './period'
import { bookingText } from './text'

const TODAY = '2026-11-13'

function sample(): AppData {
  const data = testData(TODAY)
  data.projects.projects = [
    testProject('p-alpha', { name: 'Plant Alpha', code: 'AB100200.010' }),
    testProject('p-meet', { name: 'Meetings', code: '4711', categoryId: CATEGORY_IDS.costCenter }),
    testProject('p-nocode', { name: 'Offer Omega', code: ' ', categoryId: CATEGORY_IDS.offer })
  ]
  withDays(data, [
    dayEntry('2026-10-05', [iv('07:45', '16:23')], {
      allocations: [
        { projectId: 'p-alpha', hc: 500 },
        { projectId: 'p-meet', hc: 313 }
      ]
    }),
    dayEntry('2026-10-06', [iv('07:00', '16:30')], {
      allocations: [
        { projectId: 'p-alpha', hc: 850 },
        { projectId: 'p-nocode', hc: 50 }
      ]
    }),
    dayEntry('2026-10-07', [iv('07:00', '16:30')]),
    dayEntry('2026-10-08', [], {
      workedOverrideHc: 100,
      allocations: [{ projectId: 'p-gone', hc: 100 }]
    })
  ])
  data.bookings.records.push({
    id: 'bkg-1',
    createdAt: '2026-10-06T17:00:00',
    from: '2026-10-05',
    to: '2026-10-06',
    periodLabel: '05.10.2026-06.10.2026',
    lines: [],
    items: [
      { date: '2026-10-05', projectId: 'p-alpha', hc: 500 },
      { date: '2026-10-05', projectId: 'p-meet', hc: 400 },
      { date: '2026-10-06', projectId: 'p-alpha', hc: 400 }
    ]
  })
  return data
}

describe('bookingText', () => {
  it('fills the template and appends the project name when requested', () => {
    const data = sample()
    const [alpha, meet] = data.projects.projects
    const cats = data.projects.categories
    expect(bookingText(data.settings, 'Oktober 2026', alpha!, cats[2])).toBe('Doe: Oktober 2026')
    expect(bookingText(data.settings, 'Oktober 2026', meet!, cats[0])).toBe(
      'Doe: Oktober 2026 - Meetings'
    )
    data.settings.booking.textTemplate = '{firstName} {lastName} {period} {unknown}'
    data.settings.profile.lastName = 'Doe\r\nSmith'
    expect(bookingText(data.settings, 'X', { ...meet!, name: 'Team\nMeeting' }, cats[0])).toBe(
      'Jane Doe Smith X {unknown} - Team Meeting'
    )
  })
})

describe('booked index and day status', () => {
  it('sums records', () => {
    const data = sample()
    data.bookings.records.push({ ...data.bookings.records[0]!, id: 'bkg-2' })
    const index = bookedIndex(data.bookings)
    expect(bookedHc(index, '2026-10-05', 'p-alpha')).toBe(1000)
    expect(bookedHc(index, '2026-10-07', 'p-alpha')).toBe(0)
  })
  it('classifies days', () => {
    const data = sample()
    const index = bookedIndex(data.bookings)
    const days = data.days['2026']!
    expect(dayBookingStatus(days['2026-10-05'], index)).toBe('changed') // meet 400 > 313
    expect(dayBookingStatus(days['2026-10-06'], index)).toBe('partial')
    expect(dayBookingStatus(days['2026-10-07'], index)).toBe('none')
    expect(dayBookingStatus(undefined, index)).toBe('none')
    expect(dayBookingStatus(undefined, index, '2026-10-06')).toBe('changed')
    const exact = { ...days['2026-10-06']!, allocations: [{ projectId: 'p-alpha', hc: 400 }] }
    expect(dayBookingStatus(exact, index)).toBe('booked')
    const extra = { ...exact, allocations: [...exact.allocations, { projectId: 'p-meet', hc: 0 }] }
    expect(dayBookingStatus(extra, index)).toBe('booked')
  })
})

describe('buildBooking', () => {
  it('aggregates all allocations of the period', () => {
    const data = sample()
    const p = buildBooking(data, periodForMonth('2026-10-15'), { onlyUnbooked: false }, TODAY)
    expect(p.periodLabel).toBe('Oktober 2026')
    expect(p.lines.map((l) => [l.projectId, l.hc])).toEqual([
      ['p-meet', 313],
      ['p-alpha', 1350],
      ['p-nocode', 50]
    ])
    expect(p.totalHc).toBe(1713)
    expect(p.workedHc).toBe(813 + 900 + 900 + 100)
    expect(p.allocatedHc).toBe(1813)
    expect(p.unassignedHc).toBe(900)
    expect(p.unassignedDates).toEqual(['2026-10-07'])
    expect(p.alreadyBookedHc).toBe(1300)
    expect(p.items).toHaveLength(4) // the unknown project's item is left out
    const kinds = p.warnings.map((w) => `${w.kind}:${w.projectId}`).sort()
    expect(kinds).toEqual(['missingCode:p-nocode', 'unknownProject:p-gone'])
    const meet = p.lines[0]!
    expect(meet).toEqual({
      projectId: 'p-meet',
      name: 'Meetings',
      sendingCostCenter: '4711',
      activityType: '4711',
      receiver: '4711',
      hc: 313,
      unit: 'h',
      personnelNo: '1234',
      text: 'Doe: Oktober 2026 - Meetings'
    })
    expect(p.lines[2]!.receiver).toBe('')
  })
  it('subtracts already booked hours with onlyUnbooked', () => {
    const data = sample()
    const p = buildBooking(data, periodForMonth('2026-10-15'), { onlyUnbooked: true }, TODAY)
    expect(p.lines.map((l) => [l.projectId, l.hc])).toEqual([
      ['p-alpha', 450],
      ['p-nocode', 50]
    ])
    expect(p.totalHc).toBe(500)
    expect(p.workedHc).toBe(2713)
    expect(p.warnings).toContainEqual({
      kind: 'bookedMoreThanAllocated',
      projectId: 'p-meet',
      date: '2026-10-05',
      hc: 87
    })
  })
  it('handles an empty period', () => {
    const p = buildBooking(
      testData(TODAY),
      periodForMonth('2026-10-01'),
      { onlyUnbooked: true },
      TODAY
    )
    expect(p.lines).toEqual([])
    expect(p.totalHc).toBe(0)
    expect(p.warnings).toEqual([])
  })
  it('creates a record snapshot', () => {
    const p = buildBooking(sample(), periodForMonth('2026-10-15'), { onlyUnbooked: false }, TODAY)
    const r = createBookingRecord(p, '2026-11-13T10:00:00')
    expect(r.id).toMatch(/^bkg-/)
    expect(r.from).toBe('2026-10-01')
    expect(r.to).toBe('2026-10-31')
    expect(r.periodLabel).toBe('Oktober 2026')
    expect(r.lines).toEqual(p.lines)
    expect(r.lines[0]).not.toBe(p.lines[0])
    expect(r.items).toEqual(p.items)
  })
})

describe('clipboard', () => {
  const line: BookingLine = {
    projectId: 'p',
    name: 'Plant Alpha',
    sendingCostCenter: '4711',
    activityType: '4711',
    receiver: 'AB100200.010',
    hc: 5050,
    unit: 'h',
    personnelNo: '1234',
    text: 'Doe: Oktober\t2026'
  }
  const settings = testData(TODAY).settings.booking

  it('formats hours with trimmed zeros', () => {
    expect(bookingCell(line, 'hours', settings)).toBe('50,5')
    expect(bookingCell({ ...line, hc: 700 }, 'hours', settings)).toBe('7')
    expect(bookingCell({ ...line, hc: 833 }, 'hours', settings)).toBe('8,33')
    expect(bookingCell(line, 'hours', { ...settings, decimalSeparator: '.' })).toBe('50.5')
    expect(bookingCell(line, 'text', settings)).toBe('Doe: Oktober 2026')
  })
  it("copies exactly SAP's seven columns in SAP order, without the project name", () => {
    const tsv = bookingToTsv([line, { ...line, hc: 700 }], settings)
    expect(tsv.split('\r\n')).toEqual([
      '4711\t4711\tAB100200.010\t50,5\th\t1234\tDoe: Oktober 2026',
      '4711\t4711\tAB100200.010\t7\th\t1234\tDoe: Oktober 2026'
    ])
    expect(bookingToTsv([], settings)).toBe('')
  })
  it("leaves a switched-off column empty and writes SAP's titles in the header row", () => {
    const copyColumns = SAP_COLUMNS.filter((c) => c !== 'unit' && c !== 'personnelNo')
    const custom = { ...settings, copyColumns, includeHeaderRow: true }
    expect(bookingToTsv([line], custom).split('\r\n')).toEqual([
      'Sendestelle\tSL-ST-Art\tEmpfänger-PSP-Element\tMenge gesamt\tME\tPersonalnummer\tText',
      '4711\t4711\tAB100200.010\t50,5\t\t\tDoe: Oktober 2026'
    ])
    // every row always has seven cells, so the paste never shifts
    const only = { ...settings, copyColumns: ['text' as const] }
    expect(bookingToTsv([line], only).split('\t')).toHaveLength(7)
  })
  it('still copies the name as a single column from the table', () => {
    expect(bookingColumnToText([line], 'name', settings)).toBe('Plant Alpha')
  })
})

describe('normalizeCopyColumns', () => {
  it('drops the name (copied up to 0.5.4), keeps SAP order, never ends empty', () => {
    const upTo054 = ['name', ...SAP_COLUMNS]
    expect(normalizeCopyColumns(upTo054)).toEqual(SAP_COLUMNS)
    expect(normalizeCopyColumns(['text', 'name', 'hours', 'hours', 'bogus'])).toEqual([
      'hours',
      'text'
    ])
    expect(normalizeCopyColumns(['name'])).toEqual(SAP_COLUMNS)
    expect(normalizeCopyColumns(undefined)).toEqual(SAP_COLUMNS)
    expect(normalizeCopyColumns('text')).toEqual(SAP_COLUMNS)
  })
})
