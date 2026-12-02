import { describe, expect, it } from 'vitest'
import { defaultAppData } from '../defaults'
import { createDemoData, dayEntry } from '../demo'
import { appDataProblem, docProblem, yearProblem } from './index'

const TODAY = '2026-11-16'
const DAY = '2026-11-16'

/** The demo data with one change applied, checked as a whole data set. */
function problemWith(change: (raw: Record<string, any>) => void): string | null {
  const raw = structuredClone(createDemoData(TODAY)) as unknown as Record<string, any>
  change(raw)
  return appDataProblem(raw)
}

describe('data check', () => {
  it('passes everything TimeLedger writes (demo and default data)', () => {
    expect(appDataProblem(createDemoData(TODAY) as unknown as Record<string, unknown>)).toBeNull()
    expect(appDataProblem(defaultAppData(TODAY) as unknown as Record<string, unknown>)).toBeNull()
    // Missing documents are fine: they get their defaults.
    expect(appDataProblem({})).toBeNull()
  })

  it('refuses impossible calendar dates and days stored under another date', () => {
    const day = (date: string) => ({ [date]: dayEntry(date, []) })
    expect(yearProblem('2026', day('2026-02-31'), ['days-2026.json'])).toBe(
      'days-2026.json › 2026-02-31'
    )
    expect(yearProblem('2025', day('2026-01-05'), ['y'])).toBe('y › 2026-01-05')
    expect(
      yearProblem('2026', { '2026-01-05': dayEntry('2026-01-06', []) }, ['y'])
    ).toBe('y › 2026-01-05 › date')
  })

  it('refuses negative or fractional hours, unknown kinds and clock times outside 0-24 h', () => {
    const set = (patch: Record<string, unknown>) =>
      yearProblem('2026', { [DAY]: { ...dayEntry(DAY, []), ...patch } }, ['days'])
    expect(set({ allocations: [{ projectId: 'p', hc: -50 }] })).toBe(
      `days › ${DAY} › allocations › 1 › hc`
    )
    expect(set({ allocations: [{ projectId: 'p', hc: 4.5 }] })).toBe(
      `days › ${DAY} › allocations › 1 › hc`
    )
    expect(set({ absence: { type: 'vacation', hc: '850' } })).toBe(`days › ${DAY} › absence › hc`)
    expect(set({ absence: { type: 'holiday' } })).toBe(`days › ${DAY} › absence › type`)
    expect(set({ intervals: [{ start: 480, end: 1500, kind: 'office' }] })).toBe(
      `days › ${DAY} › intervals › 1 › end`
    )
    expect(set({ intervals: [{ start: 480, end: 600, kind: 'party' }] })).toBe(
      `days › ${DAY} › intervals › 1 › kind`
    )
    expect(set({ workedOverrideHc: -1 })).toBe(`days › ${DAY} › workedOverrideHc`)
    // Time credited by hand: known rules, 'all' or whole minutes above 0.
    expect(set({ manualCredit: { frameStart: 'all', break: 20 } })).toBeNull()
    expect(set({ manualCredit: { lunch: 'all' } })).toBe(`days › ${DAY} › manualCredit › lunch`)
    expect(set({ manualCredit: { frameEnd: 2.5 } })).toBe(
      `days › ${DAY} › manualCredit › frameEnd`
    )
    expect(set({ manualCredit: 'all' })).toBe(`days › ${DAY} › manualCredit`)
    // An open interval and an end before the start are what the app may hold (shown as issues).
    expect(set({ intervals: [{ start: 480, end: null, kind: 'office' }] })).toBeNull()
    expect(set({ intervals: [{ start: 600, end: 480, kind: 'office' }] })).toBeNull()
  })

  it('allows colours only as #hex (never CSS like url(...))', () => {
    expect(
      problemWith((raw) => (raw.projects.categories[0].color = 'url(file://host/share/x.png)'))
    ).toBe('projects › categories › 1 › color')
    expect(problemWith((raw) => (raw.projects.projects[0].color = 'red'))).toBe(
      'projects › projects › 1 › color'
    )
    expect(problemWith((raw) => (raw.projects.projects[0].color = '#0891B2'))).toBeNull()
  })

  it('takes spellings of a receiver only as { code, from: "YYYY-MM" }', () => {
    const spell = (spellings: unknown) =>
      problemWith((raw) => (raw.projects.projects[0].spellings = spellings))
    expect(spell([{ code: 'AG100123' }, { code: 'MAG100123', from: '2025-04' }])).toBeNull()
    expect(spell([{ code: 'AG100123', from: 'April 2025' }])).toBe(
      'projects › projects › 1 › spellings › 1 › from'
    )
    expect(spell([{ from: '2025-04' }])).toBe('projects › projects › 1 › spellings › 1 › code')
    expect(spell('AG100123')).toBe('projects › projects › 1 › spellings')
  })

  it('refuses wrong types in documents (review findings: lists that are no lists, a NaN balance)', () => {
    expect(problemWith((raw) => (raw.projects.projects = 'not-an-array'))).toBe(
      'projects › projects'
    )
    expect(problemWith((raw) => (raw.adjustments.flextime = 'corrupt'))).toBe(
      'adjustments › flextime'
    )
    expect(problemWith((raw) => (raw.days = []))).toBe('days')
    expect(problemWith((raw) => (raw.settings.flextime.startBalanceHc = '12'))).toBe(
      'settings › flextime › startBalanceHc'
    )
    expect(problemWith((raw) => (raw.settings.flextime.startDate = '2026-02-30'))).toBe(
      'settings › flextime › startDate'
    )
    expect(problemWith((raw) => (raw.settings.ui = 'dark'))).toBe('settings › ui')
    expect(problemWith((raw) => (raw.settings.timeRules.frameStart = null))).toBeNull()
    expect(problemWith((raw) => (raw.bookings.records[0].items[0].date = '2026-13-01'))).toBe(
      'bookings › records › 1 › items › 1 › date'
    )
    expect(problemWith((raw) => (raw.holidays['2026'][0].date = 'soon'))).toBe(
      'holidays › 2026 › 1 › date'
    )
  })

  it('names the file on disk when given as the place', () => {
    expect(docProblem('weekAllocations', { '2026-11-09': [{ projectId: 'p', hc: -1 }] }, ['weekAllocations.json'])).toBe(
      'weekAllocations.json › 2026-11-09 › 1 › hc'
    )
  })
})
