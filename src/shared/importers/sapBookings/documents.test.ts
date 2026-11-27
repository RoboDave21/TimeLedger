import { describe, expect, it } from 'vitest'
import { sapBookingsText } from '../../demo/demoSapBookings'
import { sapBookingsImportProblems } from '../problems/fromSapBookings'
import { applySapBookingsPlan } from './apply'
import { parseSapBookings } from './parse'
import { planSapBookings } from './plan'
import { fileInput, OCTOBER, sapData, TODAY } from './sapTestData'
import type { SapBookingsFileInput } from './types'

/**
 * Files and documents of one SAP bookings import (review findings of 0.5.2,
 * package W3): empty files, the same document twice, "Keep" per document,
 * subtotal lines and ambiguous hours, a pasted supplement. Fictitious
 * receivers and document numbers.
 */

const NOW = '2026-11-27T10:00:00'
const OPTS = { markBooked: true, nowIso: NOW }
const ROWS = [{ code: 'AG100100.010', hours: '2,50' }]
const DOC_A = 'demo_2026-10_000001.txt'
const DOC_B = 'demo_2026-10_000002.txt'

const plan = (data = sapData(), files: SapBookingsFileInput[]) =>
  planSapBookings(data, { files, unknown: {} }, TODAY)
const bookedHc = (data: ReturnType<typeof sapData>) =>
  data.bookings.records.flatMap((r) => r.items).reduce((s, i) => s + i.hc, 0)

describe('a file without readable booking lines', () => {
  const withHours = () => {
    const data = sapData()
    data.weekAllocations['2026-10-05'] = [{ projectId: 'prj-pump', hc: 375 }]
    return data
  }

  it.each([
    ['empty', ''],
    ['unreadable', 'AG100100.010\tinvalid\tH']
  ])('an %s file never replaces the hours of its period', (_, text) => {
    const data = withHours()
    const parsed = parseSapBookings(text, 'demo_2026-10.txt')
    const input = [{ parsed, period: OCTOBER, mode: 'replace' as const }]
    const p = plan(data, input)
    expect(p.files[0]).toMatchObject({ noBookingLines: true, idle: true, removedHc: 0 })
    expect(p.ready).toBe(false)
    expect(sapBookingsImportProblems(input, p)).toContainEqual({
      file: 'demo_2026-10.txt',
      reason: 'noBookingLines',
      consequence: 'nothingRemoved'
    })
  })

  it('next to a readable period only that one is taken over; the empty one removes nothing', () => {
    const data = withHours()
    const empty = parseSapBookings('', 'demo_2026-10.txt')
    const september = fileInput(ROWS, { kind: 'month', year: 2026, month: 9 }, 'replace', 'S.txt')
    const p = plan(data, [{ parsed: empty, period: OCTOBER, mode: 'replace' }, september])
    expect(p.ready).toBe(true)
    const after = applySapBookingsPlan(data, p, OPTS)
    expect(after.weekAllocations['2026-10-05']).toEqual([{ projectId: 'prj-pump', hc: 375 }])
    expect(after.bookings.records.map((r) => r.from)).toEqual(['2026-09-01'])
  })

  it('lines that net to zero are read lines: "Replace" may clear the period', () => {
    const data = withHours()
    const zero = fileInput(
      [
        { code: 'AG100100.010', hours: '2,5' },
        { code: 'AG100100.010', hours: '2,5-' }
      ],
      OCTOBER
    )
    const p = plan(data, [zero])
    expect(p.files[0]).toMatchObject({ noBookingLines: false, removedHc: 375 })
    expect(p.ready).toBe(true)
  })
})

describe('the same document twice', () => {
  it('a copy (other file name, same number and lines) counts once', () => {
    const a = fileInput(ROWS, OCTOBER, 'replace', DOC_A)
    const copy = fileInput(ROWS, OCTOBER, 'replace', 'copy_' + DOC_A)
    const p = plan(sapData(), [a, copy])
    expect(p.importedHc).toBe(250)
    expect(p.files[0].sources[1]).toMatchObject({ copyOf: DOC_A })
    expect(p.ready).toBe(true)
    const after = applySapBookingsPlan(sapData(), p, OPTS)
    expect(bookedHc(after)).toBe(250)
    expect(after.bookings.records[0].documentNo).toBe('000001')
    expect(sapBookingsImportProblems([a, copy], p)).toContainEqual({
      file: 'copy_' + DOC_A,
      reason: 'documentCopy',
      params: { documentNo: '000001', other: DOC_A },
      consequence: 'countedOnce'
    })
  })

  it('the .txt and .xls export of one document count once', () => {
    const text = sapBookingsText([{ code: 'AG100100.010', hours: '8,000' }], {
      text: 'Muster: KW34 August 2022'
    })
    const files = ['txt', 'xls'].map((ext) => {
      const parsed = parseSapBookings(text, `Stunden_2022-08_KW34_123456789.${ext}`)
      return { parsed, period: parsed.guess!.period, mode: 'replace' as const }
    })
    expect(plan(sapData(), files).importedHc).toBe(800)
  })

  it('one number with other lines is refused until one file is removed', () => {
    const a = fileInput(ROWS, OCTOBER, 'replace', DOC_A)
    const other = fileInput(
      [{ code: 'AG100100.010', hours: '3' }],
      OCTOBER,
      'replace',
      'x_' + DOC_A
    )
    const p = plan(sapData(), [a, other])
    expect(p.ready).toBe(false)
    expect(p.documents).toEqual([
      { index: 1, documentNo: '000001', other: DOC_A, kind: 'conflict' }
    ])
    expect(sapBookingsImportProblems([a, other], p).map((x) => x.consequence)).toContain(
      'nothingTakenOver'
    )
    expect(plan(sapData(), [a]).ready).toBe(true)
  })
})

describe('"Keep" decides per document', () => {
  const first = () =>
    applySapBookingsPlan(
      sapData(),
      plan(sapData(), [fileInput(ROWS, OCTOBER, 'keep', DOC_A)]),
      OPTS
    )

  it('a new document next to one imported before is taken over', () => {
    const data = first()
    const a = fileInput(ROWS, OCTOBER, 'keep', DOC_A)
    const b = fileInput([{ code: 'AG100100.010', hours: '1,25' }], OCTOBER, 'keep', DOC_B)
    const p = plan(data, [a, b])
    expect(p.files[0]).toMatchObject({ skipped: false, importedHc: 125 })
    expect(p.files[0].sources.map((s) => !!s.known)).toEqual([true, false])
    const after = applySapBookingsPlan(data, p, OPTS)
    expect(bookedHc(after)).toBe(375)
    // The new record names only the document it takes over.
    expect(after.bookings.records[1].documentNo).toBe('000002')
    // Both known now: the period is skipped.
    expect(plan(after, [a, b]).files[0]).toMatchObject({ skipped: true, importedHc: 0 })
  })

  it('"Replace" replaces the earlier record and books both documents together', () => {
    const data = first()
    const a = fileInput(ROWS, OCTOBER, 'replace', DOC_A)
    const b = fileInput([{ code: 'AG100100.010', hours: '1,25' }], OCTOBER, 'replace', DOC_B)
    const after = applySapBookingsPlan(data, plan(data, [a, b]), OPTS)
    expect(after.bookings.records).toHaveLength(1)
    expect(after.bookings.records[0].documentNo).toBe('000001, 000002')
    expect(bookedHc(after)).toBe(375)
  })

  it('a pasted supplement without number is not taken for a numbered document with equal hours', () => {
    const data = first()
    const pasted = { ...fileInput(ROWS, OCTOBER, 'keep', ''), period: OCTOBER }
    const p = plan(data, [pasted])
    expect(p.files[0]).toMatchObject({ skipped: false, importedHc: 250, earlierImports: [] })
  })

  it('without numbers on both sides equal hours still mean "imported before"', () => {
    const once = applySapBookingsPlan(
      sapData(),
      plan(sapData(), [fileInput(ROWS, OCTOBER, 'keep', 'plain.txt')]),
      OPTS
    )
    expect(plan(once, [fileInput(ROWS, OCTOBER, 'keep', 'plain.txt')]).files[0].skipped).toBe(true)
  })
})

describe('lines that would count wrong', () => {
  it('skips subtotal lines ("*", "**") and refuses ambiguous hours, each with a problem', () => {
    const text = [
      '0001\t1000\t2000\tAG100100.010\t20,000\tH\t00001234\tMuster: Oktober 2026',
      '*\t\t\tAG100100.010\t20,000\tH\t\t\t2.000,00\tEUR',
      '**\t\t\t\t20,000\tH',
      '0002\t1000\t2000\tAG100200.020\t7.500\tH\t00001234\tMuster: Oktober 2026'
    ].join('\r\n')
    const parsed = parseSapBookings(text, 'Buchungen_2026-10.TXT')
    expect(parsed.totalHc).toBe(2000)
    expect(parsed.unread.map((u) => [u.line, u.reason, u.value])).toEqual([
      [2, 'subtotalLine', undefined],
      [3, 'subtotalLine', undefined],
      [4, 'ambiguousHours', '7.500']
    ])
    const input = [{ parsed, period: OCTOBER, mode: 'replace' as const }]
    const problems = sapBookingsImportProblems(input, plan(sapData(), input))
    expect(problems.map((p) => [p.line, p.reason, p.consequence])).toEqual([
      [2, 'subtotalLine', 'lineSkipped'],
      [3, 'subtotalLine', 'lineSkipped'],
      [4, 'ambiguousHours', 'lineSkipped']
    ])
  })
})
