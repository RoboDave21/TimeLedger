import { describe, expect, it } from 'vitest'
import { dayEntry, iv, testData, withDays } from '../../demo'
import { compareStatement } from './comparePeriod'
import { OLD_LAYOUT_FIXTURE, SHORT_TIME_FIXTURE } from './oldStatementFixture'
import { parseSapStatement } from './parse'
import { STATEMENT_FIXTURE } from './statementFixture'
import { labelKindOf, wholeDayKind } from './tokens'

const at = (h: number, m: number): number => h * 60 + m

describe('older SAP statements: old column layout and provisional days', () => {
  const result = parseSapStatement(OLD_LAYOUT_FIXTURE)
  const [march] = result.periods
  const day = (d: string) => march!.days.find((x) => x.date === `2019-03-${d}`)!

  it('reads a period written with a dash, its print date and its layout', () => {
    expect(result.periods.map((p) => [p.from, p.to])).toEqual([['2019-03-01', '2019-03-31']])
    expect(march).toMatchObject({ layout: 'old', printed: '2019-03-22' })
    expect(march).toMatchObject({ flexStartHc: 1200, flexEndHc: 478, vacationRemainingHc: 16000 })
  })

  it('puts "Rahmz" into the credited time; there is no "Ist.o.pRZ"', () => {
    expect(day('18')).toMatchObject({ targetHc: 850, creditedHc: 828, flexHc: -22 })
    expect(day('18').workedUncutHc).toBeNull()
    expect(day('19')).toMatchObject({ creditedHc: 1150, flexHc: 300 })
    expect(day('21')).toMatchObject({ targetHc: 850, creditedHc: 850, flexHc: 0 })
  })

  it('marks the days of "Vorläufige Einzelergebnisse" as provisional, without warnings', () => {
    const provisional = march!.days.filter((d) => d.provisional).map((d) => d.date.slice(8))
    expect(provisional).toEqual(['27', '28'])
    expect(day('26').provisional).toBeUndefined()
    expect(day('28')).toMatchObject({ wholeDay: 'flextime', targetHc: 850, creditedHc: 0 })
    // Neither the section title nor its week total (which holds the final days too) is a warning.
    expect(result.warnings).toEqual([])
  })

  it('still checks the week totals of the final days', () => {
    const broken = OLD_LAYOUT_FIXTURE.replace('38,50  39,78', '38,50  39,98')
    expect(parseSapStatement(broken).warnings.map((w) => w.code)).toEqual(['weekSumMismatch'])
  })

  it('recognises business trip, passive travel time, training and "DR"', () => {
    expect(day('20').stampings).toEqual([
      {
        start: at(7, 0),
        end: at(12, 0),
        label: 'Dienstreis',
        kind: 'businessTrip',
        labelKind: 'businessTrip'
      },
      {
        start: at(12, 30),
        end: at(15, 0),
        label: 'Passive RZ',
        kind: 'passiveTravel',
        labelKind: 'passiveTravel'
      }
    ])
    expect(day('20').labelKinds).toEqual(['businessTrip', 'passiveTravel'])
    expect(day('21')).toMatchObject({ wholeDay: 'other', labelKinds: ['training'] })
    expect(day('22').stampings[0]).toMatchObject({ label: 'DR', labelKind: 'businessTrip' })
    // On a continuation line without day number.
    expect(day('26').stampings[1]).toMatchObject({ label: 'Dienstreis', labelKind: 'businessTrip' })
  })

  it('reads a weekend line without stampings as a free day, not an absence', () => {
    expect(day('23')).toMatchObject({ targetHc: 0, creditedHc: 0, flexHc: 0, dayLabel: 'Sa' })
    expect(day('23').wholeDay).toBeUndefined()
    expect(wholeDayKind('So FREI')).toBeNull()
    expect(wholeDayKind('FREI')).toBeNull()
  })

  it('notes a recognised label on a line of its own', () => {
    const text = STATEMENT_FIXTURE.replace(
      '      02  Mo          07:40 16:20',
      '          Dienstreis\n      02  Mo          07:40 16:20'
    ).replace(
      '                      12:10 16:30  4,33',
      '          Dienstreis\n                      12:10 16:30  4,33'
    )
    const parsed = parseSapStatement(text)
    expect(parsed.periods[1]!.days[1]!.labelKinds).toEqual(['businessTrip'])
    // Before the first day of a period there is no day to note it on (+ the broken fixture line).
    expect(parsed.warnings.filter((w) => w.code === 'unreadableLine')).toHaveLength(2)
  })

  it('tells labels apart', () => {
    expect(labelKindOf('Dienstreise')).toBe('businessTrip')
    expect(labelKindOf('DR')).toBe('businessTrip')
    expect(labelKindOf('Dr.Termin')).toBeNull()
    expect(labelKindOf('Passive RZ')).toBe('passiveTravel')
    expect(labelKindOf('Seminar/Ku')).toBe('training')
    expect(labelKindOf('Homeoffice')).toBeNull()
  })
})

describe('short-time work (Kurzarbeit) and overnight stampings', () => {
  const result = parseSapStatement(SHORT_TIME_FIXTURE)
  const [april] = result.periods
  const day = (d: string) => april!.days.find((x) => x.date === `2020-04-${d}`)!

  it('tells short-time days from holidays by weekday and credited time', () => {
    expect(day('13')).toMatchObject({ wholeDay: 'holiday', creditedHc: 850 })
    expect(day('16')).toMatchObject({ wholeDay: 'shortTime', targetHc: 850, creditedHc: 0 })
    expect(day('16')).toMatchObject({ flexHc: -850 })
    expect(day('17')).toMatchObject({ wholeDay: 'shortTime', targetHc: 450, flexHc: -450 })
    expect(wholeDayKind('Do  MA nicht anwesend')).toBe('shortTime')
    expect(wholeDayKind('NeujMA nicht anwesend')).toBe('holiday')
    // The figures win when they are clear.
    expect(wholeDayKind('Do  MA nicht anwesend', { targetHc: 850, creditedHc: 850 })).toBe(
      'holiday'
    )
    expect(wholeDayKind('FronMA nicht anwesend', { targetHc: 850, creditedHc: 0 })).toBe(
      'shortTime'
    )
  })

  it('keeps "KUA Kurzarbeit" as a status, not a transfer, and reads "KUA STD."', () => {
    expect(april!.transfers).toEqual([])
    expect(april).toMatchObject({ shortTimeSince: '2020-04-01', shortTimeHc: 1300 })
    expect(april).toMatchObject({ layout: 'new', flexStartHc: 4000, flexEndHc: 1850 })
  })

  it('warns about an overnight stamping and still reads the day and the month', () => {
    expect(result.warnings.map((w) => [w.code, w.date])).toEqual([['endBeforeStart', '2020-04-15']])
    expect(day('15')).toMatchObject({ stampings: [], creditedHc: 0, workedUncutHc: 1200 })
    expect(day('15')).toMatchObject({ flexHc: -850 })
    expect(april!.days).toHaveLength(5)
  })
})

describe('the check (Prüfen) on older statements', () => {
  it('compares only final days; planned days are named as not listed', () => {
    const data = withDays(testData('2019-04-30', [2019]), [
      dayEntry('2019-03-18', [iv('07:40', '11:43'), iv('12:39', '16:53')]),
      dayEntry('2019-03-27', [iv('07:00', '17:00')])
    ])
    const [march] = compareStatement(data, parseSapStatement(OLD_LAYOUT_FIXTURE), '2019-04-30')
    expect(march!.days.map((d) => d.date.slice(8))).toEqual([
      '18',
      '19',
      '20',
      '21',
      '22',
      '23',
      '25',
      '26'
    ])
    expect(march!.days[0]!.differs).toBe(false)
    expect(march!.notListed).toEqual({ from: '2019-03-27', to: '2019-03-27', count: 1 })
  })

  it('does not call a short-time day a holiday; "take absence" makes it Kurzarbeit', () => {
    const data = withDays(testData('2020-05-05', [2020]), [
      dayEntry('2020-04-09', [iv('07:30', '16:00')]),
      dayEntry('2020-04-14', [iv('07:30', '12:00'), iv('12:30', '16:30')])
    ])
    const [april] = compareStatement(data, parseSapStatement(SHORT_TIME_FIXTURE), '2020-05-05')
    const thursday = april!.days.find((d) => d.date === '2020-04-16')!
    expect(thursday.diffs.map((d) => d.kind)).toEqual(['dayKind', 'flextime'])
    expect(thursday.diffs[0]).toMatchObject({ sap: 'shortTime', app: 'none' })
    expect(thursday.fix).toEqual({ kind: 'takeAbsence', type: 'shortTime' })
    expect(april!.days.find((d) => d.date === '2020-04-13')!.differs).toBe(false)
  })

  it('agrees with a Kurzarbeit day in TimeLedger (nothing credited, flextime minus the target)', () => {
    const data = withDays(testData('2020-05-05', [2020]), [
      dayEntry('2020-04-09', [iv('07:30', '16:00')]),
      dayEntry('2020-04-14', [iv('07:30', '12:00'), iv('12:30', '16:30')]),
      dayEntry('2020-04-16', [], { absence: { type: 'shortTime' } })
    ])
    const [april] = compareStatement(data, parseSapStatement(SHORT_TIME_FIXTURE), '2020-05-05')
    expect(april!.days.find((d) => d.date === '2020-04-16')!.differs).toBe(false)
  })
})
