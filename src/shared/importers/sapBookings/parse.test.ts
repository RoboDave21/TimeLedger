import { describe, expect, it } from 'vitest'
import { sapBookingsText } from '../../demo/demoSapBookings'
import { decodeTextBytes } from '../decodeText'
import { parseSapBookings, parseSapHours } from './parse'
import { guessPeriod } from './guess'
import { periodInText, periodRange, periodSegments } from './period'

/** Fictitious receivers and numbers only. */

describe('parseSapHours', () => {
  it.each([
    ['30', 3000],
    ['42,500', 4250],
    ['42,5', 4250],
    ['1.234,5', 123450],
    ['12.345.678,25', 1234567825],
    ['0,25', 25],
    [',5', 50],
    ['7,505', 751],
    ['7,504', 750],
    ['7,5049', 750],
    ['   8,000', 800],
    ['42.5', 4250],
    ['7.5000', 750],
    ['1.234,000', 123400],
    ['12.345.678', 1234567800],
    ['2,5-', -250],
    ['-2,500', -250],
    ['−1,25', -125],
    ['0,004', 0]
  ])('reads %s as %i Hc', (text, hc) => {
    expect(parseSapHours(text)).toBe(hc)
  })

  it.each(['', 'H', 'abc', '1,2,3', '12.34.5', '-'])('refuses %j', (text) => {
    expect(parseSapHours(text)).toBeNull()
  })

  // Review finding (W3): "7.500" was read as 7,500 h - from an English SAP session it is 7.5 h.
  it.each(['7.500', '1.234', '1.200-', '-7.500'])('refuses the ambiguous %j', (text) => {
    expect(parseSapHours(text)).toBeNull()
  })
})

describe('parseSapBookings', () => {
  it('reads every booking line, sums them and ignores blank lines at the end', () => {
    const text = sapBookingsText([
      { code: 'AG100100.010', hours: '30' },
      { code: 'MAG100200.020', hours: '42,500' },
      { code: 'AF100300.3.00.07', hours: '1.234,5' },
      { code: 'AF100300.3.00.05.02', hours: '2,5', unit: 'STD' },
      { code: '4711', hours: '1,25-' }
    ])
    const parsed = parseSapBookings(text, 'Buchungen_2026-10.TXT')
    expect(parsed.unread).toEqual([])
    expect(parsed.lines.map((l) => [l.line, l.code, l.hc, l.unit])).toEqual([
      [1, 'AG100100.010', 3000, 'H'],
      [2, 'MAG100200.020', 4250, 'H'],
      [3, 'AF100300.3.00.07', 123450, 'H'],
      [4, 'AF100300.3.00.05.02', 250, 'STD'],
      [5, '4711', -125, 'H']
    ])
    expect(parsed.totalHc).toBe(3000 + 4250 + 123450 + 250 - 125)
    expect(parsed.personnelNos).toEqual(['1234'])
    expect(parsed.lines[0].text).toBe('Muster: Oktober 2026')
    expect(parsed.guess).toEqual({
      period: { kind: 'month', year: 2026, month: 10 },
      source: 'fileName'
    })
  })

  it('lists lines that are no booking lines and finds the columns from the unit', () => {
    const text = [
      'Liste der Buchungen',
      'Nr\tOrg\tOrg\tEmpfänger\tMenge\tME\tPersNr\tText',
      // One org column missing: still read from the unit.
      '0001\t1000\tAG100100.010\t   8,000\tH\t00001234\tMuster: Mai 2025',
      '0002\t1000\t2000\tAG100100.010\tviel\tH\t00001234\tMuster: Mai 2025'
    ].join('\r\n')
    const parsed = parseSapBookings(text, '')
    expect(parsed.lines.map((l) => [l.code, l.hc])).toEqual([['AG100100.010', 800]])
    // The two headings have no digit: left out silently.
    expect(parsed.unread.map((u) => [u.line, u.reason, u.value])).toEqual([
      [4, 'invalidHours', 'viel']
    ])
    expect(parsed.guess).toEqual({
      period: { kind: 'month', year: 2025, month: 5 },
      source: 'text'
    })
  })

  it('reads UTF-16 with byte order mark and UTF-8 the same', () => {
    const text = sapBookingsText([{ code: 'AG100100.010', hours: '8' }], {
      text: 'Gesamtstunden März 2026'
    })
    const utf16 = new Uint8Array(2 + text.length * 2)
    utf16.set([0xff, 0xfe])
    for (let i = 0; i < text.length; i++) utf16[2 + i * 2] = text.charCodeAt(i) & 0xff
    for (let i = 0; i < text.length; i++) utf16[3 + i * 2] = text.charCodeAt(i) >> 8
    const utf8 = new TextEncoder().encode(text)
    const a = parseSapBookings(decodeTextBytes(utf16), 'a.XLS')
    const b = parseSapBookings(decodeTextBytes(utf8), 'a.TXT')
    expect(a.lines).toEqual(b.lines)
    expect(a.guess?.period).toEqual({ kind: 'month', year: 2026, month: 3 })
  })
})

describe('period suggestion', () => {
  it.each([
    ['Buchungen_2026-09', { kind: 'month', year: 2026, month: 9 }],
    ['Buchungen_Okt_2026', { kind: 'month', year: 2026, month: 10 }],
    ['export 09_2026', { kind: 'month', year: 2026, month: 9 }],
    ['KW37_2026', { kind: 'week', year: 2026, week: 37 }],
    ['2026 KW 5', { kind: 'week', year: 2026, week: 5 }],
    ['Muster: September 2026', { kind: 'month', year: 2026, month: 9 }],
    ['Gesamtstunden November 2016', { kind: 'month', year: 2016, month: 11 }],
    ['Doe: Jänner 2027 - Training', { kind: 'month', year: 2027, month: 1 }],
    ['Doe: KW34 August 2026', { kind: 'week', year: 2026, week: 34 }]
  ])('finds a period in %j', (text, period) => {
    expect(periodInText(text)).toEqual(period)
  })

  it.each(['Buchungen', 'KW60_2026', '2026-13', 'Gesamtstunden'])('finds none in %j', (text) => {
    expect(periodInText(text)).toBeNull()
  })

  it('takes the file name first, else the period most texts name', () => {
    expect(guessPeriod('Buchungen_2026-09.TXT', ['Muster: Oktober 2026'])?.source).toBe('fileName')
    expect(
      guessPeriod('export.TXT', [
        'Muster: Oktober 2026',
        'x',
        'Muster: September 2026',
        'Muster: September 2026'
      ])
    ).toEqual({ period: { kind: 'month', year: 2026, month: 9 }, source: 'text' })
    expect(guessPeriod('export.TXT', ['frei'])).toBeNull()
  })

  it('knows the days and week parts of a month and of a week', () => {
    const october = { kind: 'month', year: 2026, month: 10 } as const
    expect(periodRange(october)).toEqual({ from: '2026-10-01', to: '2026-10-31' })
    expect(periodSegments(october).map((s) => s.range.from)).toEqual([
      '2026-10-01',
      '2026-10-05',
      '2026-10-12',
      '2026-10-19',
      '2026-10-26'
    ])
    // KW 40 2026 = Mon 28 Sep .. Sun 4 Oct: two parts.
    const week = { kind: 'week', year: 2026, week: 40 } as const
    expect(periodRange(week)).toEqual({ from: '2026-09-28', to: '2026-10-04' })
    expect(periodSegments(week).map((s) => s.range)).toEqual([
      { from: '2026-09-28', to: '2026-09-30' },
      { from: '2026-10-01', to: '2026-10-04' }
    ])
    expect(periodSegments({ kind: 'week', year: 2026, week: 42 })).toHaveLength(1)
  })
})
