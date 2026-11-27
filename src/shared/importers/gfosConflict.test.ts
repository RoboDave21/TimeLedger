import { describe, expect, it } from 'vitest'
import { dayEntry, iv, testData, withDays } from '../demo/fixtures'
import { computeDay, makeDayContext } from '../rules'
import { applyGfosDay, diffGfosImport, gfosReplaced } from './gfosDiff'
import { parseGfosPaste } from './gfosPaste'

/**
 * GFOS edge cases found by two independent reviews (fictitious data): the
 * same stamping pasted twice, a clock-out typed with a dot, and stampings
 * for a day stored as a whole-day absence or with hours taken over.
 */

const TODAY = '2026-11-27'
const DATE = '2026-11-16'

describe('parsing', () => {
  it('counts the same stamping once when it is pasted twice with different notes', () => {
    const line = (note: string) => ['16.11.2026', '09:00', '11:00', '', '', '', note].join('\t')
    const parsed = parseGfosPaste([line('Demo A'), line('Demo B')].join('\r\n'))
    expect(parsed.days[0]!.intervals).toEqual([
      { start: 540, end: 660, kind: 'office', note: 'Demo A; Demo B' }
    ])
    const day = computeDay(
      DATE,
      applyGfosDay(undefined, parsed.days[0]!),
      makeDayContext(testData(TODAY), TODAY)
    )
    expect(day.issues).not.toContain('overlap')
    expect(day.workOnlyHc).toBe(200)
  })

  it('a note naming a kind wins over plain office time for the same stamping', () => {
    const parsed = parseGfosPaste('16.11.2026 08:00 12:00\n16.11.2026 08:00 12:00 Homeoffice')
    expect(parsed.days[0]!.intervals).toEqual([{ start: 480, end: 720, kind: 'homeoffice' }])
  })

  it('reports a clock-out typed with a dot ("16.30") instead of reading it as open', () => {
    const parsed = parseGfosPaste('16.11.2026\t07:00\t16.30')
    expect(parsed.days).toEqual([])
    expect(parsed.skipped).toMatchObject([
      { lineNo: 1, reason: 'invalidClockTime', value: '16.30', date: DATE }
    ])
    // An empty clock-out cell still means "still clocked in".
    expect(parseGfosPaste('16.11.2026\t07:00\t\tDoe').days[0]!.intervals[0]).toMatchObject({
      start: 420,
      end: null
    })
  })
})

describe('stampings for a day with a whole-day absence or hours taken over', () => {
  it('names the stored whole-day absence as what writing replaces', () => {
    const data = withDays(testData(TODAY), [dayEntry(DATE, [], { absence: { type: 'vacation' } })])
    const [row] = diffGfosImport(data, parseGfosPaste('16.11.2026 09:00 11:00'))
    expect(row).toMatchObject({ status: 'new', replaces: { absence: 'vacation' } })
  })

  it('writing replaces the whole-day vacation: no double counting', () => {
    const data = withDays(testData(TODAY), [dayEntry(DATE, [], { absence: { type: 'vacation' } })])
    const parsed = parseGfosPaste('16.11.2026 08:00 17:00')
    const entry = applyGfosDay(data.days['2026']![DATE], parsed.days[0]!)
    expect(entry.absence).toBeUndefined()
    const day = computeDay(DATE, entry, makeDayContext(data, TODAY))
    expect(day.vacationHc).toBe(0)
    expect(day.workedHc).toBe(day.targetHc)
    expect(day.flexDeltaHc).toBe(0)
  })

  it('writing replaces a worked value taken over on a day without clock times', () => {
    const stored = dayEntry(DATE, [], {
      workedOverrideHc: 850,
      workedOverrideSource: 'legacyExcel',
      allocations: [{ projectId: 'p', hc: 850 }]
    })
    expect(gfosReplaced(stored)).toEqual({ workedOverrideHc: 850 })
    const entry = applyGfosDay(stored, { date: DATE, intervals: [iv('08:00', '12:00')] })
    expect(entry).toEqual({
      date: DATE,
      intervals: [iv('08:00', '12:00')],
      allocations: [{ projectId: 'p', hc: 850 }]
    })
  })

  it('keeps a part-day absence and a value taken over next to clock times (no conflict)', () => {
    const partDay = dayEntry(DATE, [], { absence: { type: 'vacation', hc: 200 } })
    expect(gfosReplaced(partDay)).toBeUndefined()
    const withTimes = dayEntry(DATE, [iv('07:00', '15:00')], { workedOverrideHc: 700 })
    expect(gfosReplaced(withTimes)).toBeUndefined()
  })
})
