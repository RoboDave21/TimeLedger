import { describe, expect, it } from 'vitest'
import { decodeStatementBytes } from './decode'
import { parseSapStatement } from './parse'
import { STATEMENT_FIXTURE } from './statementFixture'
import { parseSapHc, stampingKind, wholeDayKind } from './tokens'

const at = (h: number, m: number): number => h * 60 + m

describe('SAP statement tokens', () => {
  it('reads numbers with a trailing minus, thousands and a dot as decimal mark', () => {
    expect(parseSapHc('8,50')).toBe(850)
    expect(parseSapHc('0,33-')).toBe(-33)
    expect(parseSapHc('-1,25')).toBe(-125)
    expect(parseSapHc('1.234,50')).toBe(123450)
    expect(parseSapHc('8.50')).toBe(850)
    expect(parseSapHc('8,5')).toBeNull()
    expect(parseSapHc('GNMD')).toBeNull()
  })

  it('tells kinds from labels, also cut ones', () => {
    expect(stampingKind('Mo')).toBe('office')
    expect(stampingKind('')).toBe('office')
    expect(stampingKind('Homeoffice')).toBe('homeoffice')
    expect(stampingKind('Arztbesuch')).toBe('paidAbsence')
    expect(stampingKind('Zeitausgle')).toBe('flextime')
    expect(stampingKind('Dienstreis')).toBe('businessTrip')
    expect(stampingKind('Passive RZ')).toBe('passiveTravel')
    expect(stampingKind('Seminar/Ku')).toBe('training')
    expect(stampingKind('DR')).toBe('businessTrip')
    expect(stampingKind('Dr. Huber')).toBeNull()
    expect(wholeDayKind('Urlaub')).toBe('vacation')
    expect(wholeDayKind('Nat.MA nicht anwesend')).toBe('holiday')
    expect(wholeDayKind('Krank')).toBe('sick')
    expect(wholeDayKind('Dienstreis')).toBe('other')
    expect(wholeDayKind('Mo')).toBeNull()
  })
})

describe('parseSapStatement', () => {
  const result = parseSapStatement(STATEMENT_FIXTURE)
  const [oct, nov] = result.periods

  it('finds both periods; the second page of November continues the same period', () => {
    expect(result.periods.map((p) => [p.from, p.to])).toEqual([
      ['2026-10-01', '2026-10-31'],
      ['2026-11-01', '2026-11-30']
    ])
    expect(oct!.days.map((d) => d.date.slice(8))).toEqual(['26', '27', '28', '29', '30'])
    expect(nov!.days.map((d) => d.date.slice(8))).toEqual([
      '02',
      '03',
      '04',
      '05',
      '06',
      '09',
      '10',
      '11',
      '12'
    ])
  })

  it('keeps neither name nor personnel number', () => {
    const json = JSON.stringify(result)
    expect(json).not.toContain('Doe')
    expect(json).not.toContain('Jane')
    expect(json).not.toContain('00001234')
    expect(json).not.toContain('4711')
  })

  it('reads a holiday and whole-day absences with an empty Ist.o.pRZ column', () => {
    const holiday = oct!.days[0]!
    expect(holiday).toMatchObject({ wholeDay: 'holiday', stampings: [], targetHc: 850 })
    expect(holiday).toMatchObject({ creditedHc: 850, workedUncutHc: null, flexHc: 0 })
    expect(oct!.days[2]).toMatchObject({ wholeDay: 'vacation', creditedHc: 850, flexHc: 0 })
    expect(nov!.days[3]).toMatchObject({ wholeDay: 'sick', dayLabel: 'Krank' })
    expect(nov!.days[6]).toMatchObject({ wholeDay: 'other', dayLabel: 'Dienstreis' })
  })

  it('collects the stampings of a multi-line day with their kinds and the figures of the last line', () => {
    const day = nov!.days[2]!
    expect(day.stampings).toEqual([
      { start: at(7, 5), end: at(8, 0), label: 'Mi', kind: 'office' },
      { start: at(8, 0), end: at(8, 30), label: 'Arztbesuch', kind: 'paidAbsence' },
      { start: at(8, 30), end: at(12, 15), label: '', kind: 'office' },
      { start: at(13, 30), end: at(16, 30), label: 'Homeoffice', kind: 'homeoffice' }
    ])
    expect(day).toMatchObject({ targetHc: 850, creditedHc: 817, workedUncutHc: 767, flexHc: -33 })
  })

  it('reads negative flextime that includes a transfer', () => {
    expect(nov!.days[7]).toMatchObject({ creditedHc: 992, flexHc: -858 })
    expect(nov!.days[5]!.stampings[0]).toMatchObject({ label: 'Zeitausgle', kind: 'flextime' })
  })

  it('reads the totals, transfers and wage types', () => {
    expect(oct).toMatchObject({ flexStartHc: 1000, flexEndHc: 600, vacationRemainingHc: 15000 })
    expect(nov).toMatchObject({ flexStartHc: 600, flexEndHc: -166, vacationRemainingHc: 15000 })
    expect(nov!.transfers).toEqual([
      {
        from: '2026-11-11',
        to: '2026-11-11',
        code: '0005',
        text: 'Umbuchung: GLZ-Saldo',
        hc: -1000
      }
    ])
    expect(oct!.wageTypes).toEqual([
      { code: '0KZV', text: 'Kernzeitverletzung', date: '2026-10-27', hc: 25 },
      { code: '9H01', text: 'C-19 HO-Tage', date: '2026-10-30', hc: 100 }
    ])
  })

  it('turns broken lines into warnings, with the week sums still matching', () => {
    expect(result.warnings.map((w) => [w.code, w.date ?? null])).toEqual([
      ['invalidClockTime', '2026-11-11'],
      ['unreadableLine', null],
      ['noDayValues', '2026-11-12'],
      ['unreadableListLine', null]
    ])
    expect(result.warnings[0]!.value).toBe('25:10')
    expect(result.warnings[1]!.text).toBe('?? kaputt ??')
    expect(result.warnings[3]!.value).toBe('Zeitlohnarten')
  })

  it('warns when a week sum does not match the days (columns misread)', () => {
    const broken = STATEMENT_FIXTURE.replace('38,50  39,50', '38,50  39,90')
    const codes = parseSapStatement(broken).warnings.map((w) => w.code)
    expect(codes).toContain('weekSumMismatch')
  })

  it('counts a transfer on a day without a day line (Saturday month end) in the week total', () => {
    // The October transfer moved from Thursday 29 (which then shows +1,00) to Saturday 31:
    // SAP's week total still holds it, no day line does.
    const weekend = STATEMENT_FIXTURE.replace(
      ' 29.10.2026 29.10.2026  0005',
      ' 31.10.2026 31.10.2026  0005'
    ).replace('9,50   9,50   4,00-', '9,50   9,50   1,00 ')
    const parsed = parseSapStatement(weekend)
    expect(parsed.periods[0]!.transfers[0]!.from).toBe('2026-10-31')
    expect(parsed.warnings.map((w) => w.code)).not.toContain('weekSumMismatch')
    // Without that transfer the printed total really does not match.
    const noTransfer = weekend.replace(/^ 31\.10\.2026 .*$/m, '')
    const codes = parseSapStatement(noTransfer).warnings.map((w) => [w.code, w.date])
    expect(codes).toContainEqual(['weekSumMismatch', '2026-10-30'])
  })

  it('reads lines without the column header by the order of the numbers', () => {
    const lines = STATEMENT_FIXTURE.split('\n').filter((l) => !/Beguz/.test(l))
    const p = parseSapStatement(lines.join('\r\n'))
    expect(p.warnings.some((w) => w.code === 'noColumnHeader')).toBe(true)
    expect(p.periods[1]!.days[2]).toMatchObject({ creditedHc: 817, flexHc: -33 })
    expect(p.periods[0]!.days[2]).toMatchObject({ creditedHc: 850, flexHc: 0, workedUncutHc: null })
  })

  it('tolerates numbers shifted by a column or two', () => {
    const shifted = STATEMENT_FIXTURE.replace(
      '      02  Mo          07:40 16:20  8,67   8,50   8,17   8,17   0,33-',
      '      02  Mo          07:40 16:20   8,67  8,50    8,17  8,17    0,33-'
    )
    const day = parseSapStatement(shifted).periods[1]!.days[0]!
    expect(day).toMatchObject({ targetHc: 850, creditedHc: 817, flexHc: -33 })
  })

  it('returns nothing (no crash) for nonsense and empty text', () => {
    expect(parseSapStatement('')).toEqual({ periods: [], warnings: [] })
    expect(parseSapStatement('hello\nworld 12,00\n02 Mo 07:00').periods).toEqual([])
  })

  it('flags a day number outside the period', () => {
    const text = STATEMENT_FIXTURE.replace('      30  Homeoffice', '      32  Homeoffice')
    const codes = parseSapStatement(text).warnings.map((w) => w.code)
    expect(codes).toContain('dayOutsidePeriod')
  })
})

describe('decodeStatementBytes', () => {
  it('reads UTF-8 with a byte order mark and Windows-1252', () => {
    const utf8 = new Uint8Array([0xef, 0xbb, 0xbf, ...new TextEncoder().encode('Übersicht')])
    expect(decodeStatementBytes(utf8)).toBe('Übersicht')
    const cp1252 = new Uint8Array([0xdc, 0x62, 0x80])
    expect(decodeStatementBytes(cp1252)).toBe('Üb€')
  })
})
