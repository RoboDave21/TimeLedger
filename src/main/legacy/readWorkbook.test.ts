import { describe, expect, it } from 'vitest'
import { legacyErrorCode } from '@shared/importers'
import { clockOf, columnLetters, dateOf, plain } from './cellValue'
import { readLegacyWorkbook } from './readWorkbook'
import { fictitiousWorkbook } from './testWorkbook'

describe('cell values', () => {
  it('unwraps formula, rich text and hyperlink values', () => {
    expect(plain({ formula: '1+1', result: 2 })).toBe(2)
    expect(plain({ richText: [{ text: 'a ' }, { text: 'b' }] })).toBe('a b')
    expect(plain({ text: 'link', hyperlink: 'https://example.com' })).toBe('link')
    expect(plain({ error: '#N/A' })).toBeNull()
  })
  it('reads dates and times in UTC, rounded to the minute', () => {
    expect(dateOf(new Date(Date.UTC(2026, 0, 2)))).toBe('2026-01-02')
    expect(dateOf(46024)).toBe('2026-01-02')
    expect(dateOf(5)).toBeNull()
    expect(clockOf(new Date(Date.UTC(1899, 11, 30, 7, 29, 59, 990)))).toBe(450)
    expect(clockOf(0.3125)).toBe(450)
    expect(clockOf('07:30')).toBe(450)
    expect(clockOf('URL')).toBeNull()
  })
  it('names columns', () => {
    expect([1, 26, 27, 349].map(columnLetters)).toEqual(['A', 'Z', 'AA', 'MK'])
  })
})

describe('readLegacyWorkbook', () => {
  it('reads projects per category', async () => {
    const r = readLegacyWorkbook(await fictitiousWorkbook(), 'Demo.xlsx')
    expect(r.fileName).toBe('Demo.xlsx')
    const p = (key: string, name: string, code: string, categoryKey: string, archived = false) => ({
      key,
      name,
      code,
      categoryKey,
      archived
    })
    expect(r.projects).toEqual([
      p('col-25', 'Training', '4711', 'costCenter'),
      p('col-26', 'Team meeting', '', 'costCenter'),
      p('col-43', 'Demo development', 'DE-0001.010', 'development', true),
      p('col-107', 'Demo plant', 'AB-1234.020', 'execution'),
      p('col-227', 'Demo offer', 'OF-0042', 'offer'),
      p('col-347', 'Misc', 'MI-0001', 'other')
    ])
  })

  it('reads days: times, notes from the GFOS sheet, markers, hours, comments', async () => {
    const r = readLegacyWorkbook(await fictitiousWorkbook(), 'Demo.xlsx')
    expect(r.year).toBe(2026)
    expect(r.days.map((d) => d.date)).toEqual([
      '2025-12-31',
      '2026-01-02',
      '2026-01-05',
      '2026-01-07',
      '2026-01-09',
      '2026-01-13'
    ])
    const jan2 = r.days[1]!
    expect(jan2.intervals).toEqual([
      { start: 450, end: 720, kind: 'homeoffice' },
      { start: 750, end: 960, kind: 'paidAbsence', note: 'Arztbesuch' },
      { start: 1020, end: null, kind: 'office' }
    ])
    expect(jan2.allocations).toEqual([
      { projectKey: 'col-25', hc: 250 },
      { projectKey: 'col-107', hc: 425 }
    ])
    expect(jan2.note).toBe('Workshop day')
    expect(r.days[2]).toEqual({
      date: '2026-01-05',
      intervals: [],
      allocations: [],
      absence: { type: 'vacation' }
    })
    expect(r.days[3]!.absence).toEqual({ type: 'flextime' })
    expect(r.days[4]!.intervals).toEqual([{ start: 450, end: 720, kind: 'office' }])
    expect(r.days[5]!.note).toBe('Rich comment')
  })

  it('collects structured warnings', async () => {
    const r = readLegacyWorkbook(await fictitiousWorkbook(), 'Demo.xlsx')
    expect(r.warnings).toEqual([
      // Negative hours are skipped, but said.
      { code: 'negativeHours', date: '2026-01-02', cell: 'AQ8', value: '-1' },
      { code: 'unknownMarker', date: '2026-01-08', marker: 'KRK' },
      { code: 'endBeforeStart', date: '2026-01-09' },
      { code: 'endWithoutStart', date: '2026-01-09' },
      { code: 'hoursWithoutProject', column: 'AA', days: 2 },
      { code: 'holidayWithoutName', date: '2026-01-09' }
    ])
  })

  it('reads holidays, profile and flextime start', async () => {
    const r = readLegacyWorkbook(await fictitiousWorkbook(), 'Demo.xlsx')
    expect(r.holidays).toEqual([
      { date: '2026-01-01', name: 'Neujahr' },
      { date: '2026-01-06', name: 'Demo holiday' }
    ])
    expect(r.profile).toEqual({
      firstName: 'Jane',
      lastName: 'Doe',
      personnelNo: '1234',
      costCenter: '4711',
      activityType: '4711'
    })
    expect(r.flextimeStartBalanceHc).toBe(1250)
    expect(r.flextimeStartDate).toBe('2025-12-31')
  })

  it('refuses a workbook without the hours sheet', async () => {
    const wb = await fictitiousWorkbook(false)
    let message = ''
    try {
      readLegacyWorkbook(wb, 'Other.xlsx')
    } catch (err) {
      message = err instanceof Error ? err.message : ''
    }
    expect(legacyErrorCode(message)).toBe('noHoursSheet')
  })
})
