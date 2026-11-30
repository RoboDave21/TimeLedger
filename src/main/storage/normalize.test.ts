import { describe, expect, it } from 'vitest'
import type { BookingRecord } from '@shared/types'
import { normalizeAppData } from './normalize'

/** Loading bookings.json with and without document numbers (fictitious values). */

const record = (extra: Partial<BookingRecord> = {}): BookingRecord => ({
  id: 'bkg-1',
  createdAt: '2026-11-23T10:00:00',
  from: '2026-10-01',
  to: '2026-10-31',
  periodLabel: 'Oktober 2026',
  lines: [],
  items: [],
  ...extra
})

describe('normalizeAppData: booking records', () => {
  it('keeps the document number and loads older records unchanged', () => {
    const stored = { records: [record({ documentNo: '123456789' }), record({ id: 'bkg-2' })] }
    const data = normalizeAppData(JSON.parse(JSON.stringify({ bookings: stored })), '2026-11-23')
    expect(data.bookings.records[0].documentNo).toBe('123456789')
    expect(data.bookings.records[1]).toEqual(record({ id: 'bkg-2' }))
    expect('documentNo' in data.bookings.records[1]).toBe(false)
  })
})

describe('normalizeAppData: the import correction twins of up to 0.5.0', () => {
  it('drops a record + an older-style correction exactly cancelling it, nothing else', () => {
    const item = { date: '2026-10-05', projectId: 'prj-x', hc: 800, scope: 'week' as const }
    const stored = {
      records: [
        record({ id: 'A', items: [item] }),
        record({ id: 'C', createdAt: '2026-11-25T09:00:00', items: [{ ...item, hc: -800 }] }),
        record({ id: 'B', createdAt: '2026-11-25T09:00:00', items: [item] }),
        record({ id: 'P', createdAt: '2026-11-26T09:00:00', items: [{ ...item, hc: -100 }] })
      ]
    }
    const data = normalizeAppData(JSON.parse(JSON.stringify({ bookings: stored })), '2026-11-26')
    expect(data.bookings.records.map((r) => r.id)).toEqual(['B', 'P'])
  })
})

describe('normalizeAppData: 24 / 31 December switches', () => {
  it('gives settings from before the switches both days free and keeps the holiday list', () => {
    const holidays = { '2019': [{ date: '2019-12-25', name: 'Christmas Day' }] }
    const raw = { settings: { ui: { theme: 'dark' } }, holidays }
    const data = normalizeAppData(JSON.parse(JSON.stringify(raw)), '2026-11-27')
    expect(data.settings.companyDays).toEqual({
      christmasEve: true,
      newYearsEve: true,
      exceptions: []
    })
    expect(data.holidays).toEqual(holidays)
  })

  it('keeps stored switches and exceptions', () => {
    const companyDays = {
      christmasEve: false,
      newYearsEve: true,
      exceptions: [{ date: '2019-12-24', free: true, fromSap: true }]
    }
    const data = normalizeAppData({ settings: { companyDays } }, '2026-11-27')
    expect(data.settings.companyDays).toEqual(companyDays)
  })
})

describe('normalizeAppData: the columns of "Copy for SAP"', () => {
  it('drops the project name copied up to 0.5.4 and keeps the rest in SAP order', () => {
    const booking = { copyColumns: ['name', 'text', 'receiver', 'hours'], includeHeaderRow: true }
    const data = normalizeAppData({ settings: { booking } }, '2026-11-30')
    expect(data.settings.booking.copyColumns).toEqual(['receiver', 'hours', 'text'])
    expect(data.settings.booking.includeHeaderRow).toBe(true)
  })
  it('gives all seven SAP columns when only the name was copied', () => {
    const booking = { copyColumns: ['name'] }
    const data = normalizeAppData({ settings: { booking } }, '2026-11-30')
    expect(data.settings.booking.copyColumns).toHaveLength(7)
    expect(data.settings.booking.copyColumns).not.toContain('name')
  })
})
