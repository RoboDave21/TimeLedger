import { describe, expect, it } from 'vitest'
import { demoSapStatementText } from '../../demo'
import { decodeTextBytes } from '../decodeText'
import { statementProblems } from '../problems/fromParsers'
import { parseSapStatement } from './parse'

/**
 * Edges of reading a time statement (review findings of 0.5.2, package W3):
 * page breaks, a bad day number, "Mehrarbeit" in a day line, UTF-16, a
 * print cut off before its day table. Fictitious statements only.
 */

const HEAD = [
  '                                   Zeitnachweisliste',
  '      gedruckt am:          05.12.2026                                Seite:   1',
  '      Auswertungszeitraum       01.11.2026   30.11.2026'
]
const PAGE2 = [
  '                                   Zeitnachweisliste',
  '      gedruckt am:          05.12.2026                                Seite:   2',
  '      Auswertungszeitraum       01.11.2026   30.11.2026'
]
const DAYS = [
  '                                   Einzelergebnisse',
  '      Tag Text        Beguz Enduz  erf.  Sollz Ist.Z. Ist.o.pRZ  Glz   pfl.   frei'
]
const day = (no: string, label = 'Mo') =>
  `      ${no}  ${label.padEnd(10)}  08:00 17:00  9,00   8,50   8,50   8,50   0,00           GNMD`

describe('page breaks', () => {
  it('after a repeated header of the same period the totals go on', () => {
    const text = [
      ...HEAD,
      ...DAYS,
      day('02'),
      '                                   Summenübersicht',
      '      GLZ-Saldo Vorperiode           12,00',
      ...PAGE2,
      '',
      '      GLZ-Saldo akt. Periode         14,35    0,00          Resturlaub      120,00'
    ].join('\r\n')
    const parsed = parseSapStatement(text)
    expect(parsed.warnings).toEqual([])
    expect(parsed.periods).toHaveLength(1)
    expect(parsed.periods[0]).toMatchObject({
      flexStartHc: 1200,
      flexEndHc: 1435,
      vacationRemainingHc: 12000
    })
  })

  it('after a repeated header the day table goes on', () => {
    const text = [...HEAD, ...DAYS, day('02'), ...PAGE2, '', day('03', 'Di')].join('\r\n')
    const parsed = parseSapStatement(text)
    expect(parsed.periods[0]!.days.map((d) => d.date)).toEqual(['2026-11-02', '2026-11-03'])
  })
})

describe('day numbers and lines', () => {
  it('one bad day number leaves the following days of the month valid', () => {
    const text = [...HEAD, ...DAYS, day('32'), day('02'), day('03', 'Di')].join('\r\n')
    const parsed = parseSapStatement(text)
    expect(parsed.periods[0]!.days.map((d) => d.date)).toEqual(['2026-11-02', '2026-11-03'])
    expect(parsed.warnings.map((w) => [w.code, w.lineNo])).toEqual([['dayOutsidePeriod', 6]])
  })

  it('"Mehrarbeit" is skipped only as the column subheader, not in a day line', () => {
    const sub = '================                     Mehrarbeit    Üstd. 50 %   Üstd. 100 %'
    const text = [...HEAD, ...DAYS.slice(0, 1), sub, DAYS[1]!, day('02', 'Mehrarbeit')].join('\r\n')
    const parsed = parseSapStatement(text)
    expect(parsed.warnings).toEqual([])
    expect(parsed.periods[0]!.days).toHaveLength(1)
    expect(parsed.periods[0]!.days[0]!.stampings).toHaveLength(1)
  })
})

describe('encodings', () => {
  it('reads a statement saved as UTF-16, with and without byte order mark', () => {
    const text = demoSapStatementText('2026-11-14')
    const plain = parseSapStatement(text)
    // UTF-16 little endian as Notepad writes it ("Unicode").
    const utf16 = (bom: boolean) => {
      const start = bom ? 2 : 0
      const out = new Uint8Array(start + text.length * 2)
      if (bom) out.set([0xff, 0xfe])
      for (let i = 0; i < text.length; i++) {
        out[start + i * 2] = text.charCodeAt(i) & 0xff
        out[start + i * 2 + 1] = text.charCodeAt(i) >> 8
      }
      return out
    }
    for (const bytes of [utf16(true), utf16(false)]) {
      const parsed = parseSapStatement(decodeTextBytes(bytes))
      expect(parsed).toEqual(plain)
    }
  })
})

describe('a print cut off before its day table', () => {
  it('is warned about, with the line of its period', () => {
    const parsed = parseSapStatement([...HEAD, ''].join('\r\n'))
    expect(parsed.periods).toHaveLength(1)
    expect(parsed.warnings).toEqual([
      { code: 'noDayTable', lineNo: 3, text: 'Auswertungszeitraum 01.11.2026 30.11.2026' }
    ])
    expect(statementProblems('cut.txt', parsed.warnings)).toEqual([
      {
        file: 'cut.txt',
        line: 3,
        text: 'Auswertungszeitraum 01.11.2026 30.11.2026',
        reason: 'noDayTable',
        consequence: 'periodSkipped'
      }
    ])
  })
})
