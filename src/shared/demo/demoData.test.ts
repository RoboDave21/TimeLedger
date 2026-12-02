import { afterEach, describe, expect, it, vi } from 'vitest'
import { dayBookingStatus, bookedIndex } from '../booking/booked'
import { segmentBookingStatus } from '../booking/segmentStatus'
import { addDays } from '../calendar/dates'
import { weekSegmentOf } from '../calendar/monthSegments'
import { sapDifferencesOf } from '../stats/sapDifferences'
import { summarizeSegment } from '../stats/segmentSummary'
import { computeRange } from '../rules/range'
import { flextimeBalance } from '../rules/flextime'
import { vacationSummary } from '../rules/vacation'
import { createDemoData } from './demoData'
import { createRng } from './rng'
import { DEMO_PAIR_IDS } from './demoSpellingPair'
import { mergePartners, planMerge } from '../projects'

const TODAY = '2026-11-13'

afterEach(() => vi.restoreAllMocks())

describe('createRng', () => {
  it('is deterministic', () => {
    const a = createRng(42)
    const b = createRng(42)
    const xs = Array.from({ length: 5 }, () => a.next())
    expect(Array.from({ length: 5 }, () => b.next())).toEqual(xs)
    expect(xs.every((x) => x >= 0 && x < 1)).toBe(true)
    const r = createRng(1)
    for (let i = 0; i < 100; i++) {
      const v = r.int(3, 5)
      expect(v >= 3 && v <= 5).toBe(true)
    }
  })
})

describe('createDemoData', () => {
  it('is deterministic and does not use Math.random', () => {
    const spy = vi.spyOn(Math, 'random')
    const a = createDemoData(TODAY)
    const b = createDemoData(TODAY)
    expect(spy).not.toHaveBeenCalled()
    expect(JSON.stringify(a)).toBe(JSON.stringify(b))
  })

  it('has fictitious profile and projects', () => {
    const d = createDemoData(TODAY)
    expect(d.settings.profile.lastName).toBe('Doe')
    expect(d.projects.projects).toHaveLength(19)
    expect(d.projects.projects.filter((p) => p.status === 'archived')).toHaveLength(3)
    expect(d.projects.projects.filter((p) => p.subPositions?.length)).toHaveLength(3)
    expect(d.projects.projects.filter((p) => p.pinned)).toHaveLength(3)
    expect(Object.keys(d.holidays).sort()).toEqual(['2025', '2026', '2027'])
    expect(d.settings.flextime.startBalanceHc).toBe(1250)
  })

  it('produces plausible days', () => {
    const d = createDemoData(TODAY)
    const days = computeRange(d, { from: addDays(TODAY, -16 * 7), to: addDays(TODAY, -1) }, TODAY)
    const working = days.filter((x) => x.targetHc > 0)
    expect(working.length).toBeGreaterThan(70)
    for (const x of working) {
      expect(x.issues).not.toContain('noData')
      expect(x.issues).not.toContain('overlap')
      expect(x.issues).not.toContain('invalidInterval')
      expect(x.issues).not.toContain('overAllocated')
      if (x.absenceType === undefined) {
        expect(x.workedHc).toBeGreaterThan(350)
        // The longest: a day that keeps SAP's value of 11.40 h (SAP did not cut after 19:00).
        expect(x.workedHc).toBeLessThan(1200)
      }
    }
    expect(days.filter((x) => x.absenceType === 'vacation').length).toBeGreaterThanOrEqual(4)
    expect(days.some((x) => x.absenceType === 'flextime')).toBe(true)
    expect(days.some((x) => x.absenceType === 'sick')).toBe(true)
    // Days with a rest, not counting weeks whose rest is covered by week-level hours.
    const unassigned = days.filter(
      (x) => x.unassignedHc > 0 && d.weekAllocations[weekSegmentOf(x.date).range.from] === undefined
    )
    expect(unassigned.length).toBeGreaterThanOrEqual(6)
    expect(unassigned.length).toBeLessThanOrEqual(12)
    expect(vacationSummary(d, 2026, TODAY).plannedHc).toBeGreaterThan(0)
    expect(Number.isInteger(flextimeBalance(d, TODAY, TODAY))).toBe(true)
  })

  it('has a few weeks with week-level hours, one of them split between two months', () => {
    const d = createDemoData(TODAY)
    const starts = Object.keys(d.weekAllocations).sort()
    expect(starts.length).toBeGreaterThanOrEqual(3)
    const segments = starts.map((s) => weekSegmentOf(s))
    expect(segments.every((s) => s.range.from === starts[segments.indexOf(s)])).toBe(true)
    expect(segments.some((s) => s.partial)).toBe(true)
    for (const s of segments) {
      const summary = summarizeSegment(d, s, TODAY)
      expect(summary.weekAssignedHc).toBeGreaterThan(0)
      expect(summary.overAssignedHc).toBe(0)
    }
    // One week mixes day and week-level hours.
    expect(
      segments.some((s) => {
        const summary = summarizeSegment(d, s, TODAY)
        return summary.dayAssignedHc > 0 && summary.weekAssignedHc > 0
      })
    ).toBe(true)
  })

  it('has a booking record for the last complete month', () => {
    const d = createDemoData(TODAY)
    const [record] = d.bookings.records
    expect(record?.from).toBe('2026-10-01')
    expect(record?.to).toBe('2026-10-31')
    expect(record?.periodLabel).toBe('Oktober 2026')
    expect(record?.lines.length).toBeGreaterThan(3)
    const index = bookedIndex(d.bookings)
    expect(dayBookingStatus(d.days['2026']?.['2026-10-07'], index)).toBe('booked')
    for (const date of ['2026-10-07', '2026-10-14', '2026-10-21', '2026-10-28']) {
      expect(segmentBookingStatus(d, weekSegmentOf(date), index)).toBe('booked')
    }
    expect(record?.items.some((i) => i.scope === 'week')).toBe(true)
  })

  it('stays consistent for other dates', () => {
    for (const today of ['2026-01-02', '2026-03-02', '2028-02-29', '2026-07-31']) {
      const d = createDemoData(today)
      const days = computeRange(d, { from: addDays(today, -120), to: addDays(today, 30) }, today)
      for (const x of days) {
        expect(x.issues.filter((i) => i !== 'unassigned' && i !== 'noData')).toEqual([])
      }
      expect(d.bookings.records[0]?.lines.length).toBeGreaterThan(0)
    }
  })

  it('works around a year boundary', () => {
    const d = createDemoData('2027-01-05')
    expect(Object.keys(d.days).sort()).toEqual(['2026', '2027'])
    expect(d.bookings.records[0]?.periodLabel).toBe('Dezember 2026')
    expect(d.settings.flextime.startDate).toBe('2026-01-01')
  })
})

describe('demo days that keep SAP’s value', () => {
  it('has one day SAP did not cut after 19:00 and one with another break', () => {
    const d = createDemoData(TODAY)
    const days = computeRange(d, { from: addDays(TODAY, -40), to: TODAY }, TODAY)
    const found = sapDifferencesOf(d, days, TODAY).days.map((x) => [x.reason.kind, x.diffHc])
    expect(found).toEqual([
      ['frameEnd', 40],
      ['break', -25]
    ])
  })
})

describe('the AG / MAG pair of the demo', () => {
  it('is offered for merging, with hours on both and one overlapping month', () => {
    const d = createDemoData(TODAY)
    const ag = d.projects.projects.find((p) => p.id === DEMO_PAIR_IDS.older)!
    const mag = d.projects.projects.find((p) => p.id === DEMO_PAIR_IDS.newer)!
    expect(mergePartners(d.projects.projects).get(ag.id)).toEqual([mag])
    const plan = planMerge(d, ag, mag)
    expect([...plan.olderMonths.keys()].sort()).toEqual(['2026-07', '2026-08', '2026-09', '2026-10'])
    expect(plan.spellings.spellings).toEqual([
      { code: 'AG100150.010' },
      { code: 'MAG100150.010', from: '2026-10' }
    ])
    expect(plan.spellings.overlap).toEqual(['2026-10'])
  })
})
