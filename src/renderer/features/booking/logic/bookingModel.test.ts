import { describe, expect, it } from 'vitest'
import {
  bookedIndex,
  buildBooking,
  createBookingRecord,
  periodForDay,
  periodForMonth
} from '@shared/booking'
import { CATEGORY_IDS } from '@shared/defaults'
import { dayEntry, iv, testData, testProject, withDays } from '@shared/demo/fixtures'
import type { AppData } from '@shared/types'
import { bookingModel } from './bookingModel'
import { applyTextOverride, cleanOverride, sapHours, sourcesOf, visibleColumns } from './lines'

const TODAY = '2026-11-13'
const OCTOBER = periodForMonth('2026-10-01')

function sample(): AppData {
  const data = testData(TODAY)
  data.projects.projects = [
    testProject('a', { name: 'Alpha' }),
    testProject('m', { name: 'Meetings', code: '', categoryId: CATEGORY_IDS.costCenter })
  ]
  withDays(data, [
    dayEntry('2026-10-05', [iv('07:00', '15:30')], {
      allocations: [
        { projectId: 'a', hc: 500 },
        { projectId: 'm', hc: 100 }
      ]
    }),
    // 4 h worked, 5 h assigned: over-assigned in that week.
    dayEntry('2026-10-13', [iv('07:00', '11:00')], { allocations: [{ projectId: 'a', hc: 500 }] })
  ])
  data.weekAllocations = { '2026-10-05': [{ projectId: 'a', hc: 200 }] }
  return data
}

const model = (data: AppData, onlyUnbooked = true, textOverride = '', period = OCTOBER) =>
  bookingModel(data, period, { onlyUnbooked, textOverride }, TODAY, bookedIndex(data.bookings))

describe('bookingModel', () => {
  it('builds the table and the things that need attention', () => {
    const m = model(sample())
    expect(m.table.lines.map((l) => [l.name, l.hc, l.text])).toEqual([
      ['Meetings', 100, 'Doe: Oktober 2026 - Meetings'],
      ['Alpha', 1200, 'Doe: Oktober 2026']
    ])
    expect(m.missingReceiver).toEqual([{ projectId: 'm', hc: 100 }])
    expect(m.overAssigned.map((w) => [w.segment.range.from, w.overHc])).toEqual([
      ['2026-10-12', 100]
    ])
    expect(m.differences).toEqual([])
    expect(m.cuts).toEqual([])
    expect(m.stillOpen).toBe(false)
    expect(m.unbookedSwitchMatters).toBe(false)
    expect(m.empty).toBeNull()
    expect(m.status).toBe('none')
  })
  it('applies the text override to the table and to what is recorded', () => {
    const m = model(sample(), true, '  Nachtrag\nOktober ')
    expect(m.table.lines.map((l) => l.text)).toEqual(['Nachtrag Oktober', 'Nachtrag Oktober'])
    expect(m.toRecord.lines.map((l) => l.text)).toEqual(['Nachtrag Oktober', 'Nachtrag Oktober'])
  })
  it('tells "all booked" from "no hours" and records only unbooked hours', () => {
    const data = sample()
    const preview = buildBooking(data, OCTOBER, { onlyUnbooked: true }, TODAY)
    data.bookings.records.push(createBookingRecord(preview, '2026-10-31T16:00:00'))
    const booked = model(data)
    expect(booked.table.lines).toEqual([])
    expect(booked.empty).toBe('allBooked')
    expect(booked.unbookedSwitchMatters).toBe(true)
    expect(booked.status).toBe('booked')
    const all = model(data, false)
    expect(all.table.lines).toHaveLength(2)
    expect(all.toRecord.lines).toEqual([])
    expect(model(data, true, '', periodForMonth('2026-09-01')).empty).toBe('noHours')
    // Reduced after booking -> differences.
    data.days['2026']!['2026-10-05']!.allocations = [{ projectId: 'a', hc: 300 }]
    expect(model(data).differences.map((d) => [d.projectId, d.diffHc])).toEqual([
      ['a', 200],
      ['m', 100]
    ])
    expect(model(data).status).toBe('changed')
  })
  it('names cut segments with whole-week hours for a day period', () => {
    const m = model(sample(), true, '', periodForDay('2026-10-06'))
    expect(m.cuts.map((c) => [c.segment.range.from, c.weekHc, c.countedHere])).toEqual([
      ['2026-10-05', 200, false]
    ])
  })
})

describe('lines helpers', () => {
  it('cleans the override and leaves lines alone without one', () => {
    expect(cleanOverride(' a \r\n b ')).toBe('a b')
    const lines = model(sample()).table.lines
    expect(applyTextOverride(lines, '  ')).toBe(lines)
  })
  it('shows the name, then the copied columns in SAP order', () => {
    const booking = sample().settings.booking
    booking.copyColumns = ['text', 'hours']
    expect(visibleColumns(booking)).toEqual(['name', 'hours', 'text'])
    expect(sapHours(1250, booking)).toBe('12,5')
    expect(sapHours(-300, { ...booking, decimalSeparator: '.' })).toBe('-3')
  })
  it('lists the sources of a line by date, week-level after day hours', () => {
    const { items, lines } = model(sample()).table
    const line = lines.find((l) => l.projectId === 'a')!
    expect(sourcesOf(items, line)).toEqual([
      { date: '2026-10-05', projectId: 'a', hc: 500 },
      { date: '2026-10-05', projectId: 'a', hc: 200, scope: 'week' },
      { date: '2026-10-13', projectId: 'a', hc: 500 }
    ])
    // A line of one spelling (a period across AG / MAG) has only its days.
    const part = { ...line, spellingRange: { from: '2026-10-06', to: '2026-10-31' } }
    expect(sourcesOf(items, part).map((i) => i.date)).toEqual(['2026-10-13'])
  })
})
