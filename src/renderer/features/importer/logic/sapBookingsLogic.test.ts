import { describe, expect, it } from 'vitest'
import type { SapFilePlan } from '@shared/importers'
import {
  monthSplit,
  overParts,
  overReason,
  sapImportInEffect,
  switchPeriodKind,
  yearOptions
} from './sapBookingsModel'

/** A file plan with only what the over decisions read. */
function file(mode: 'replace' | 'keep', overHc: number[], existing: number[][] = []): SapFilePlan {
  return {
    mode,
    overHc,
    existing: existing.map((perSegmentHc, i) => ({
      key: `prj-${i}`,
      perSegmentHc,
      totalHc: perSegmentHc.reduce((s, v) => s + v, 0)
    }))
  } as unknown as SapFilePlan
}

describe('over weeks', () => {
  it('names the parts over and why', () => {
    expect(overParts(file('replace', [0, 36, 0, 5]))).toEqual([1, 3])
    expect(overReason(file('replace', [0, 0]))).toBeNull()
    expect(overReason(file('replace', [0, 36]))).toBe('sap')
    // Kept hours in the part that is over: they are the reason.
    expect(overReason(file('keep', [0, 36], [[100, 650]]))).toBe('keep')
    // Kept hours only in another part: SAP has more than worked.
    expect(overReason(file('keep', [0, 36], [[100, 0]]))).toBe('sap')
  })
})

describe('period choice', () => {
  it('offers six years back, one ahead and the chosen one, newest first', () => {
    expect(yearOptions(2026, undefined)).toEqual([2027, 2026, 2025, 2024, 2023, 2022, 2021, 2020])
    expect(yearOptions(2026, 2016).at(-1)).toBe(2016)
  })

  it('switches between month and week by the Thursday rule', () => {
    // October 2026 starts on a Thursday: week 40.
    expect(switchPeriodKind({ kind: 'month', year: 2026, month: 10 }, 'week')).toEqual({
      kind: 'week',
      year: 2026,
      week: 40
    })
    // September 2026: first Thursday 3 Sep, week 36.
    expect(switchPeriodKind({ kind: 'month', year: 2026, month: 9 }, 'week')).toMatchObject({
      week: 36
    })
    // Week 1 of 2027 (Thursday 7 Jan) is a January week.
    expect(switchPeriodKind({ kind: 'week', year: 2027, week: 1 }, 'month')).toEqual({
      kind: 'month',
      year: 2027,
      month: 1
    })
    expect(switchPeriodKind(null, 'week')).toBeNull()
  })
})

describe('the "taken over" note', () => {
  it('stays while the import is in effect', () => {
    const written = {}
    const later = {}
    expect(sapImportInEffect(written, written, [])).toBe(true)
    expect(sapImportInEffect(written, later, [{ data: { weekAllocations: written } }])).toBe(true)
    expect(sapImportInEffect(written, later, [{ data: { weekAllocations: {} } }])).toBe(false)
  })
})

describe('a calendar week across two months', () => {
  const plan = (kind: 'week' | 'month', starts: string[], rows: number[][]) =>
    ({
      period: kind === 'week' ? { kind, year: 2026, week: 40 } : { kind, year: 2026, month: 9 },
      segments: starts.map((from) => ({ range: { from, to: from } })),
      rows: rows.map((perSegmentHc) => ({ perSegmentHc }))
    }) as unknown as SapFilePlan

  it('says how much goes to which month', () => {
    expect(
      monthSplit(
        plan(
          'week',
          ['2026-09-28', '2026-10-01'],
          [
            [1000, 2000],
            [200, 800]
          ]
        )
      )
    ).toEqual([
      { year: 2026, month: 9, hc: 1200 },
      { year: 2026, month: 10, hc: 2800 }
    ])
  })

  it('leaves out a month that gets nothing', () => {
    expect(monthSplit(plan('week', ['2026-08-27', '2026-09-01'], [[4000, 0]]))).toEqual([
      { year: 2026, month: 8, hc: 4000 }
    ])
  })

  it('stays quiet for one part, a month or nothing entered', () => {
    expect(monthSplit(plan('week', ['2026-10-05'], [[4000]]))).toBeNull()
    expect(monthSplit(plan('month', ['2026-09-28', '2026-10-01'], [[1, 2]]))).toBeNull()
    expect(monthSplit(plan('week', ['2026-09-28', '2026-10-01'], []))).toBeNull()
  })
})
