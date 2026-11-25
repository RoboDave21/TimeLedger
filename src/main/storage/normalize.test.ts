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
