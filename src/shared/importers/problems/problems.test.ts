import { describe, expect, it } from 'vitest'
import { demoSapHistoryFiles, sapBookingsText, testData } from '../../demo'
import { STATEMENT_FIXTURE } from '../sapStatement/statementFixture'
import { parseGfosPaste } from '../gfosPaste'
import { parseSapBookings } from '../sapBookings/parse'
import { parseSapStatement } from '../sapStatement/parse'
import { planSapImport } from '../sapImport/plan'
import { gfosProblems, legacyProblems, sapBookingsProblems, statementProblems } from './fromParsers'
import { sapImportProblems } from './fromSapImport'
import { problemsByFile, shortText } from './text'

/** Fictitious data only (docs: AGENTS.md "No company data"). */
const row = (cells: string[]): string => cells.join('\t')
const gfos = (date: string, start: string, end: string): string =>
  row([date, '1', '30T', '1234', date, '1', start, end, 'Doe', 'Jane', 'Dienstag', '', '1'])

describe('GFOS problems', () => {
  const text = [
    'ui-button',
    'Datum\tNr\tTyp\tPersNr\tDatum\tNr\tKommen\tGehen',
    gfos('01.09.2026', '07:38', '16:50'),
    gfos('02.09.2026', '7:6O', '16:50'),
    gfos('03.09.2026', '07:38', '16:5O'),
    gfos('31.02.2026', '07:00', '08:00'),
    gfos('1.9.26', '07:00', '08:00'),
    row(['Mittwoch', '07:00', '08:00']),
    row(['04.09.2026', 'Urlaub'])
  ].join('\r\n')
  const parsed = parseGfosPaste(text)
  const problems = gfosProblems(parsed)

  it('names line, reason, the failing cell and the day; noise stays silent', () => {
    expect(parsed.days.map((d) => d.date)).toEqual(['2026-09-01'])
    expect(problems.map((p) => [p.line, p.reason, p.params?.value, p.date])).toEqual([
      [4, 'invalidClockTime', '7:6O', '2026-09-02'],
      [5, 'invalidClockTime', '16:5O', '2026-09-03'],
      [6, 'invalidDate', '31.02.2026', undefined],
      [7, 'dateFormat', '1.9.26', undefined],
      [8, 'noDate', undefined, undefined],
      [9, 'noClockTime', undefined, '2026-09-04']
    ])
    expect(problems.every((p) => p.file === '' && p.consequence === 'lineSkipped')).toBe(true)
    expect(problems[0]!.text).toContain('7:6O')
  })
})

describe('SAP time statement problems', () => {
  it('a period line that cannot be read, a figure without value, days before any period', () => {
    const broken = STATEMENT_FIXTURE.replace(
      'Auswertungszeitraum       01.11.2026   30.11.2026',
      'Auswertungszeitraum       31.11.2026   30.11.2026'
    ).replace(/GLZ-Saldo Vorperiode(\s+)(-?[\d.]+,\d{2}-?)/, 'GLZ-Saldo Vorperiode$1zwölf')
    const warnings = parseSapStatement(broken).warnings
    const codes = warnings.map((w) => w.code)
    expect(codes).toContain('unreadablePeriod')
    const period = warnings.find((w) => w.code === 'unreadablePeriod')!
    // Only the label and its dates are kept of a header line.
    expect(period.text).toBe('Auswertungszeitraum       31.11.2026   30.11.2026')
    const figure = warnings.find((w) => w.code === 'unreadableFigure')
    expect(figure?.value).toBe('GLZ-Saldo Vorperiode')

    const noHeader = parseSapStatement(
      'Einzelergebnisse\n Tag Text  Beguz Enduz erf.  Sollz\n 02  Mo   07:40 16:20 8,67  7,70'
    )
    expect(noHeader.warnings.map((w) => w.code)).toEqual(['noPeriod'])
  })

  it('becomes problems with reason, value and what happens', () => {
    const p = statementProblems('2026-11.txt', [
      {
        code: 'invalidClockTime',
        lineNo: 40,
        text: 'Homeoffice 25:10',
        date: '2026-11-11',
        value: '25:10'
      },
      { code: 'unreadableListLine', lineNo: 90, text: 'XXXX', value: 'Zeitlohnarten' },
      { code: 'weekSumMismatch', lineNo: 50, date: '2026-11-08' }
    ])
    expect(p.map((x) => [x.file, x.line, x.reason, x.params, x.consequence])).toEqual([
      ['2026-11.txt', 40, 'invalidClockTime', { value: '25:10' }, 'stampingSkipped'],
      ['2026-11.txt', 90, 'unreadableListLine', { section: 'Zeitlohnarten' }, 'lineSkipped'],
      ['2026-11.txt', 50, 'weekSumMismatch', undefined, 'checkWeek']
    ])
  })
})

describe('SAP bookings problems', () => {
  it('names the unit, the hours or the receiver that failed; headings stay silent', () => {
    const good = sapBookingsText([{ code: 'AG100100.010', hours: '8' }]).split('\r\n')[0]!
    const text = [
      'Liste der gebuchten Stunden',
      good,
      good.replace('\tH\t', '\tMIN\t'),
      good.replace('8', '8x'),
      good.replace('AG100100.010', 'Muster Projekt'),
      'Summe 8,00'
    ].join('\r\n')
    const parsed = parseSapBookings(text, '2026-10.txt')
    const problems = sapBookingsProblems(parsed)
    expect(parsed.lines).toHaveLength(1)
    expect(problems.map((p) => [p.line, p.reason, p.params?.value])).toEqual([
      [3, 'unknownUnit', 'MIN'],
      [4, 'invalidHours', '8x'],
      [5, 'invalidReceiver', 'Muster Projekt'],
      [6, 'noUnit', undefined]
    ])
    expect(problems.every((p) => p.file === '2026-10.txt')).toBe(true)
  })
})

describe('old Excel workbook problems', () => {
  it('names the cell and the value', () => {
    const problems = legacyProblems({
      fileName: 'Stunden.xlsx',
      year: 2026,
      profile: {},
      projects: [],
      days: [],
      holidays: [],
      warnings: [
        { code: 'unreadableHours', date: '2026-01-05', cell: 'AQ9', value: '7,5' },
        { code: 'unreadableDate', cell: 'C12', value: '31.02.2026' },
        { code: 'unreadableFlextimeStart', cell: 'U3', value: 'zehn' },
        { code: 'hoursWithoutProject', column: 'AA', days: 2 }
      ]
    })
    expect(problems.map((p) => [p.column, p.date, p.reason, p.consequence])).toEqual([
      ['AQ9', '2026-01-05', 'unreadableHours', 'cellSkipped'],
      ['C12', undefined, 'unreadableDate', 'lineSkipped'],
      ['U3', undefined, 'unreadableFlextimeStart', 'startNotSet'],
      [undefined, undefined, 'hoursWithoutProject', 'hoursSkipped']
    ])
  })
})

describe('problems of the import of old years', () => {
  const files = demoSapHistoryFiles('2026-11-26')
  const plan = planSapImport(testData('2026-11-26'), files, '2026-11-26')
  const problems = sapImportProblems(files, ['notes.txt'], plan)

  it('names files that are no statements, provisional days and a period printed twice', () => {
    expect(problems).toContainEqual({
      file: 'notes.txt',
      reason: 'noStatement',
      consequence: 'fileSkipped'
    })
    const provisional = problems.filter((p) => p.reason === 'provisionalDays')
    expect(provisional.length).toBeGreaterThan(0)
    expect(provisional[0]!.dateTo! >= provisional[0]!.date!).toBe(true)
    const twice = problems.filter((p) => p.reason === 'periodInOtherFile')
    expect(twice).toHaveLength(plan.duplicates.length)
    expect(twice.every((p) => p.params?.other)).toBe(true)
    // The early print is not used; the prints before the late reprint still give the remaining vacation.
    const notUsed = twice.filter((p) => p.consequence === 'periodNotUsed')
    expect(notUsed.map((p) => p.date)).toEqual(['2024-05-01'])
    expect(twice.filter((p) => p.consequence === 'onlyVacationUsed')).toHaveLength(3)
  })
})

describe('problem helpers', () => {
  it('cuts long lines and groups by file in the given order', () => {
    expect(shortText('a\tb')).toBe('a   b')
    expect(shortText('x'.repeat(200))).toHaveLength(140)
    const groups = problemsByFile(
      [
        { file: 'b.txt', line: 9, reason: 'noUnit', consequence: 'lineSkipped' },
        { file: 'a.txt', reason: 'noStatement', consequence: 'fileSkipped' },
        { file: 'b.txt', line: 2, reason: 'noUnit', consequence: 'lineSkipped' }
      ],
      ['a.txt']
    )
    expect(groups.map((g) => [g.file, g.problems.map((p) => p.line ?? null)])).toEqual([
      ['a.txt', [null]],
      ['b.txt', [2, 9]]
    ])
  })
})
