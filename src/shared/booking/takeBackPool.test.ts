import { describe, expect, it } from 'vitest'
import { dayEntry, testData, testProject, withDays } from '../demo/fixtures'
import type { AppData, BookingRecord } from '../types'
import { createBookingRecord, buildBooking } from './aggregate'
import { bookedIndex } from './booked'
import { bookingDifferences, createCorrectionRecord } from './correction'
import { isCorrectionRecord } from './links'
import { periodForDay } from './period'
import { bookedInRange, takeBackRecords } from './takeBack'

/**
 * Taking back a booking that several corrections lower: the hours taken back
 * are one pool, so they lift the corrections only once. Fictitious data; the
 * first two cases are the reproductions of two independent reviews.
 */

const TODAY = '2026-11-27'
const DAY = '2026-10-01'
const PERIOD = periodForDay(DAY)

/** One day of booking history driven through the real booking functions. */
function ledger(projects = ['demo']) {
  const data: AppData = testData(TODAY)
  data.projects.projects = projects.map((id) => testProject(id))
  let clock = 0
  const stamp = () => new Date(Date.UTC(2026, 10, 1, 0, clock++)).toISOString()
  return {
    data,
    set(hcs: Record<string, number>) {
      const allocations = Object.entries(hcs).map(([projectId, hc]) => ({ projectId, hc }))
      withDays(data, [dayEntry(DAY, [], { allocations })])
    },
    book(): BookingRecord | null {
      const preview = buildBooking(data, PERIOD, { onlyUnbooked: true }, TODAY)
      if (preview.lines.length === 0) return null
      const record = createBookingRecord(preview, stamp())
      data.bookings.records.push(record)
      return record
    },
    correct(): BookingRecord | null {
      const diff = bookingDifferences(data, PERIOD.range)
      const record = createCorrectionRecord(data, PERIOD, diff, stamp())
      if (record) data.bookings.records.push(record)
      return record
    }
  }
}

const booked = (records: readonly BookingRecord[]) => bookedInRange(records, PERIOD.range).hc

describe('taking back with several corrections', () => {
  it('book 2 h, then 8 h more; lower to 8 h and to 6 h; take back the 2 h: 6 h stay (not 8 h)', () => {
    const l = ledger()
    l.set({ demo: 200 })
    const first = l.book()!
    l.set({ demo: 1000 })
    l.book()
    l.set({ demo: 800 })
    l.correct()
    l.set({ demo: 600 })
    l.correct()
    const before = l.data.bookings.records
    expect(booked(before)).toBe(600)
    const after = takeBackRecords(before, [first.id]).records
    expect(booked(after)).toBe(600)
  })

  it('4 h + 4 h, lowered by 2 h and 5 h; taking back the second 4 h leaves 1 h (not 3 h)', () => {
    const l = ledger()
    l.set({ demo: 400 })
    l.book()
    l.set({ demo: 800 })
    const second = l.book()!
    l.set({ demo: 600 })
    const c1 = l.correct()!
    l.set({ demo: 100 })
    const c2 = l.correct()!
    expect(booked(l.data.bookings.records)).toBe(100)
    const result = takeBackRecords(l.data.bookings.records, [second.id])
    expect(booked(result.records)).toBe(100)
    // The 4 h taken back cover the first correction (-2 h) and 2 h of the second.
    expect(result.removed).toEqual([second.id, c1.id])
    expect(result.reduced).toEqual([c2.id])
    expect(result.records.find((r) => r.id === c2.id)?.items[0]?.hc).toBe(-300)
  })
})

/** A small deterministic random generator (same sequences on every run). */
function rng(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 2 ** 32
  }
}

describe('invariant: taking back a positive booking never increases what stays booked', () => {
  it('holds over generated sequences of entering, booking and correcting', () => {
    const next = rng(20261127)
    const pick = (n: number) => Math.floor(next() * n)
    let checked = 0
    for (let run = 0; run < 600; run++) {
      const l = ledger(['a', 'b'])
      const hours = { a: 0, b: 0 }
      const steps = 2 + pick(9)
      for (let step = 0; step < steps; step++) {
        const action = pick(3)
        if (action === 0) {
          hours.a = pick(9) * 50
          hours.b = pick(5) * 100
          l.set(hours)
        } else if (action === 1) l.book()
        else l.correct()
      }
      const records = l.data.bookings.records
      const before = bookedIndex({ records: [...records] })
      for (const record of records.filter((r) => !isCorrectionRecord(r))) {
        const after = bookedIndex({ records: takeBackRecords(records, [record.id]).records })
        for (const [key, value] of after) {
          expect(Math.max(0, value)).toBeLessThanOrEqual(Math.max(0, before.get(key) ?? 0))
        }
        expect(booked(takeBackRecords(records, [record.id]).records)).toBeLessThanOrEqual(
          booked(records)
        )
        checked++
      }
    }
    // Enough take-backs were tried to mean something.
    expect(checked).toBeGreaterThan(300)
  })
})
