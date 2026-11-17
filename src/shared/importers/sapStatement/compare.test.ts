import { describe, expect, it } from 'vitest'
import { dayEntry, iv, testData, withDays } from '../../demo'
import type { AppData, DayEntry } from '../../types'
import type { DayCheck, PeriodCheck } from './checkTypes'
import { compareStatement, differingDays } from './comparePeriod'
import { takeAllKinds, takeAllTimes, takeKindsEntry } from './fixes'
import { sapFrameCutHc } from './frameCut'
import { parseSapStatement } from './parse'
import { STATEMENT_FIXTURE } from './statementFixture'

const TODAY = '2026-12-05'

/** The app's days exactly as the fixture statement shows them. */
function matchingDays(): DayEntry[] {
  return [
    // Before both periods: the app's data starts earlier than the statement.
    dayEntry('2026-09-30', [iv('07:30', '16:00')]),
    dayEntry('2026-10-27', [iv('07:30', '12:00'), iv('12:30', '16:00')]),
    dayEntry('2026-10-28', [], { absence: { type: 'vacation' } }),
    dayEntry('2026-10-29', [iv('07:00', '11:30'), iv('12:00', '17:00')]),
    dayEntry('2026-10-30', [iv('07:00', '12:00', 'homeoffice')]),
    dayEntry('2026-11-02', [iv('07:40', '16:20')]),
    dayEntry('2026-11-03', [iv('07:30', '11:40'), iv('12:10', '16:30')]),
    dayEntry('2026-11-04', [
      iv('07:05', '08:00'),
      iv('08:00', '08:30', 'paidAbsence'),
      iv('08:30', '12:15'),
      iv('13:30', '16:30', 'homeoffice')
    ]),
    dayEntry('2026-11-05', [], { absence: { type: 'sick' } }),
    dayEntry('2026-11-06', [
      iv('06:40', '12:40', 'homeoffice'),
      iv('13:20', '14:00', 'homeoffice')
    ]),
    dayEntry('2026-11-09', [iv('08:30', '09:15', 'flextime'), iv('09:15', '17:45', 'homeoffice')]),
    dayEntry('2026-11-10', [], { absence: { type: 'otherPaid' } }),
    dayEntry('2026-11-11', [iv('07:20', '11:35'), iv('12:05', '17:45')])
  ]
}

function appData(change: (days: DayEntry[]) => DayEntry[] = (d) => d): AppData {
  const data = withDays(testData(TODAY, [2026]), change(matchingDays()))
  data.settings.flextime = {
    startBalanceHc: 1000,
    startDate: '2026-10-01',
    payouts: [],
    payoutSkips: []
  }
  data.settings.vacation.entitlementHcPerYear = 15850
  data.adjustments.flextime = [
    { id: 'a1', date: '2026-10-29', hc: -500, note: 'Umbuchung' },
    { id: 'a2', date: '2026-11-11', hc: -1000, note: 'Umbuchung' }
  ]
  return data
}

function check(data: AppData, text = STATEMENT_FIXTURE): PeriodCheck[] {
  return compareStatement(data, parseSapStatement(text), TODAY)
}

function day(checks: PeriodCheck[], date: string): DayCheck {
  const found = checks.flatMap((c) => c.days).find((d) => d.date === date)
  if (!found) throw new Error(`no check for ${date}`)
  return found
}

const replaceDay = (days: DayEntry[], date: string, entry: DayEntry | null): DayEntry[] =>
  entry ? days.map((d) => (d.date === date ? entry : d)) : days.filter((d) => d.date !== date)

describe('compareStatement - a correctly recorded month agrees', () => {
  const checks = check(appData())

  it('finds no difference on worked days, doctor visit, sick, other absence, holiday, vacation', () => {
    expect(checks.flatMap((c) => c.days.filter((d) => d.differs))).toEqual([])
    expect(checks[0]!.days.map((d) => d.date.slice(8))).toEqual(['26', '27', '28', '29', '30'])
    expect(checks[1]!.days).toHaveLength(9)
  })

  it('compares the balances at start and end and the remaining vacation', () => {
    for (const c of checks) {
      expect(c.balances.flexStart.differs).toBe(false)
      expect(c.balances.flexEnd.differs).toBe(false)
      expect(c.balances.vacation.differs).toBe(false)
    }
    expect(checks[1]!.balances.flexEnd).toEqual({ appHc: -166, sapHc: -166, differs: false })
  })

  it('finds the transfers among the flextime corrections and the core-time violations', () => {
    expect(checks[1]!.transfers.map((t) => t.correctionId)).toEqual(['a2'])
    expect(checks[1]!.transfers[0]!.byPayout).toBe(false)
    expect(checks[1]!.missingPayouts).toEqual([])
    expect(checks[0]!.coreViolations).toEqual([
      { date: '2026-10-27', hc: 25, appHint: false, appGapHc: 0 }
    ])
  })
})

describe('compareStatement - differences', () => {
  it('a day credited less by SAP with the same stampings offers "take value"', () => {
    const text = STATEMENT_FIXTURE.replace(
      '8,50   8,17   8,17   0,33-',
      '8,50   7,92   7,92   0,58-'
    )
    const d = day(check(appData(), text), '2026-11-02')
    expect(d.diffs).toEqual([{ kind: 'credited', appHc: 817, sapHc: 792 }])
    expect(d.figure).toEqual({ kind: 'credited', appHc: 817, sapHc: 792 })
    expect(d.fix).toEqual({ kind: 'takeValue', workedHc: 792 })
  })

  it('derives the value net of credited part-day absences, and refuses a negative one', () => {
    const text = STATEMENT_FIXTURE.replace(
      '8,50   8,17   8,17   0,33-',
      '8,50   9,17   8,17   0,67 '
    )
    const withPart = appData((days) =>
      replaceDay(
        days,
        '2026-11-02',
        dayEntry('2026-11-02', [iv('07:40', '16:20')], { absence: { type: 'vacation', hc: 50 } })
      )
    )
    expect(day(check(withPart, text), '2026-11-02').fix).toEqual({
      kind: 'takeValue',
      workedHc: 867
    })
    const tooMuch = appData((days) =>
      replaceDay(
        days,
        '2026-11-03',
        dayEntry('2026-11-03', [iv('07:30', '11:40'), iv('12:10', '16:30')], {
          absence: { type: 'vacation', hc: 900 }
        })
      )
    )
    const d = day(check(tooMuch), '2026-11-03')
    expect(d.diffs.map((x) => x.kind)).toEqual(['credited'])
    expect(d.fix).toBeNull()
    expect(d.noFix).toBe('negative')
  })

  it('an extra and a shifted interval offer "take times", a re-kinded one only "take kinds"', () => {
    const data = appData((days) => {
      let out = replaceDay(
        days,
        '2026-11-11',
        dayEntry('2026-11-11', [iv('07:20', '11:35'), iv('12:05', '17:45'), iv('18:00', '18:30')])
      )
      out = replaceDay(out, '2026-11-02', dayEntry('2026-11-02', [iv('07:45', '16:20')]))
      return replaceDay(
        out,
        '2026-11-04',
        dayEntry('2026-11-04', [
          iv('07:05', '08:00'),
          iv('08:00', '08:30', 'paidAbsence'),
          iv('08:30', '12:15'),
          iv('13:30', '16:30')
        ])
      )
    })
    const checks = check(data)
    const extra = day(checks, '2026-11-11')
    expect(extra.diffs[0]).toEqual({
      kind: 'extraInApp',
      range: { start: 1080, end: 1110 },
      appKind: 'office'
    })
    expect(extra.fix?.kind).toBe('takeTimes')
    expect(day(checks, '2026-11-02').diffs[0]).toEqual({
      kind: 'times',
      sap: { start: 460, end: 980 },
      app: { start: 465, end: 980 }
    })
    const kind = day(checks, '2026-11-04')
    expect(kind.diffs).toEqual([
      {
        kind: 'intervalKind',
        range: { start: 810, end: 990 },
        sapKind: 'homeoffice',
        appKind: 'office'
      }
    ])
    expect(kind.figure.appHc).toBe(817)
    expect(kind.fix).toEqual({
      kind: 'takeKinds',
      changes: [{ start: 810, end: 990, kind: 'homeoffice' }]
    })
    expect(takeAllTimes(checks[1]!).map((t) => t.date)).toEqual(['2026-11-02', '2026-11-11'])
    expect(takeAllKinds(checks[1]!).map((t) => t.date)).toEqual(['2026-11-04'])
  })

  it('a day missing in the app takes all stampings with their kinds', () => {
    const d = day(check(appData((days) => replaceDay(days, '2026-11-06', null))), '2026-11-06')
    expect(d.diffs[0]).toMatchObject({ kind: 'missingTimes' })
    expect(d.fix).toEqual({
      kind: 'takeTimes',
      intervals: [
        { start: 400, end: 760, kind: 'homeoffice' },
        { start: 800, end: 840, kind: 'homeoffice' }
      ]
    })
  })

  it('vacation in the app where SAP has sick leave is a kind difference without a fix', () => {
    const data = appData((days) =>
      replaceDay(days, '2026-11-05', dayEntry('2026-11-05', [], { absence: { type: 'vacation' } }))
    )
    const d = day(check(data), '2026-11-05')
    expect(d.diffs).toEqual([{ kind: 'dayKind', sap: 'sick', app: 'vacation', sapLabel: 'Krank' }])
    expect(d.noFix).toBe('dayKind')
  })

  it('times on a whole-day absence are not replaced (the day is opened instead)', () => {
    const data = appData((days) =>
      replaceDay(days, '2026-11-03', dayEntry('2026-11-03', [], { absence: { type: 'vacation' } }))
    )
    const d = day(check(data), '2026-11-03')
    expect(d.diffs.map((x) => x.kind)).toEqual(['missingTimes', 'dayKind'])
    expect(d.noFix).toBe('dayKind')
  })

  it('a missing transfer shows on the transfer list and in the balances, not on the day', () => {
    const data = appData()
    data.adjustments.flextime = data.adjustments.flextime.filter((a) => a.id !== 'a2')
    const nov = check(data)[1]!
    expect(nov.transfers[0]!.correctionId).toBeNull()
    expect(day([nov], '2026-11-11').differs).toBe(false)
    expect(nov.balances.flexEnd).toEqual({ appHc: 834, sapHc: -166, differs: true })
  })

  it('a flextime deduction for a core-time violation is named as such', () => {
    const text = STATEMENT_FIXTURE.replace(
      '8,50   8,00   8,00   0,50-',
      '8,50   8,00   8,00   0,75-'
    )
    const d = day(check(appData(), text), '2026-10-27')
    expect(d.diffs).toEqual([{ kind: 'coreTime', hc: 25 }])
    expect(d.figure).toEqual({ kind: 'flextime', appHc: -50, sapHc: -75 })
    expect(d.noFix).toBe('coreTime')
  })

  it('a day only in the app and a day with SAP figures but nothing in the app', () => {
    const text = STATEMENT_FIXTURE.replace(
      '      12  Do\n',
      '      12  Do                              8,50   0,00          8,50-\n'
    )
    const data = appData((days) => [...days, dayEntry('2026-11-07', [iv('09:00', '11:00')])])
    const checks = check(data, text)
    expect(day(checks, '2026-11-07').diffs).toEqual([
      { kind: 'notInSap', ranges: [{ start: 540, end: 660 }] }
    ])
    const empty = day(checks, '2026-11-12')
    expect(empty.diffs).toEqual([
      { kind: 'emptyInApp' },
      { kind: 'flextime', appHc: 0, sapHc: -850, transferHc: 0 }
    ])
    expect(empty.figure.kind).toBe('flextime')
  })

  it('a holiday the app does not know is a kind difference', () => {
    const data = appData()
    data.holidays['2026'] = data.holidays['2026']!.filter((h) => h.date !== '2026-10-26')
    const d = day(check(data), '2026-10-26')
    expect(d.diffs[0]).toMatchObject({ kind: 'dayKind', sap: 'holiday', app: 'none' })
  })

  it('lists the days that differ per period with their differences', () => {
    const data = appData((days) => replaceDay(days, '2026-11-06', null))
    const result = differingDays(check(data))
    expect(result['2026-10-01|2026-10-31']).toEqual({})
    expect(Object.keys(result['2026-11-01|2026-11-30']!)).toEqual(['2026-11-06'])
    expect(result['2026-11-01|2026-11-30']!['2026-11-06']![0]!.kind).toBe('missingTimes')
  })
})

describe('compareStatement - remaining vacation and "Adjust carry-over"', () => {
  it('offers nothing while the remaining vacation agrees', () => {
    expect(check(appData()).map((c) => c.vacationFix)).toEqual([null, null])
  })

  it('sets the carry-over of the vacation year containing the period end so both agree', () => {
    const data = appData()
    data.settings.vacation.yearStart = { month: 9, day: 1 }
    data.settings.vacation.carryOverHcByYear = { '2026': 300, '2025': 9999 }
    const [, nov] = check(data)
    expect(nov!.balances.vacation).toEqual({ appHc: 15300, sapHc: 15000, differs: true })
    expect(nov!.vacationFix).toEqual({
      startYear: 2026,
      from: '2026-09-01',
      to: '2027-08-31',
      oldHc: 300,
      newHc: 0,
      sapHc: 15000
    })
    data.settings.vacation.carryOverHcByYear['2026'] = nov!.vacationFix!.newHc
    const after = check(data)[1]!
    expect(after.balances.vacation.differs).toBe(false)
    expect(after.vacationFix).toBeNull()
  })

  it('with the default start the carry-over of the calendar year is adjusted', () => {
    const data = appData()
    data.adjustments.vacation = [{ id: 'v', date: '2026-02-02', hc: -400, note: '' }]
    const fix = check(data)[1]!.vacationFix
    expect(fix).toMatchObject({ startYear: 2026, from: '2026-01-01', oldHc: 0, newHc: 400 })
  })
})

describe('compareStatement - outside the app data', () => {
  it('days the statement does not list at its start or end are named, not differences', () => {
    const cut = STATEMENT_FIXTURE.replace(/ {6}30 {2}Homeoffice.*\n/, '')
    const data = appData((days) => [...days, dayEntry('2026-10-22', [iv('08:00', '12:00')])])
    const [oct] = check(data, cut)
    expect(oct!.notListed).toEqual({ from: '2026-10-22', to: '2026-10-30', count: 2 })
    expect(oct!.days.map((d) => d.date.slice(8))).toEqual(['26', '27', '28', '29'])
  })

  it('a period without stored days is not checked; days before the first entry are named', () => {
    const data = appData((days) => days.filter((d) => d.date >= '2026-10-29'))
    data.settings.flextime.startDate = '2026-10-29'
    const [oct] = check(data)
    expect(oct!.before).toEqual({ from: '2026-10-26', to: '2026-10-28', count: 3 })
    expect(oct!.days.map((d) => d.date.slice(8))).toEqual(['29', '30'])
    const onlyNov = appData((days) => days.filter((d) => d.date >= '2026-11-01'))
    expect(check(onlyNov)[0]!.noAppData).toBe(true)
  })
})

describe('compareStatement - days that differ only in the kind', () => {
  const homeAsOffice = (days: DayEntry[]): DayEntry[] =>
    replaceDay(
      days,
      '2026-11-06',
      dayEntry('2026-11-06', [iv('06:40', '12:40'), iv('13:20', '14:00', 'homeoffice')], {
        note: 'kept'
      })
    )

  it('office where SAP has home office, same times: only "take kinds", which keeps the rest', () => {
    const data = appData(homeAsOffice)
    const d = day(check(data), '2026-11-06')
    expect(d.diffs.map((x) => x.kind)).toEqual(['intervalKind'])
    expect(d.fix).toEqual({
      kind: 'takeKinds',
      changes: [{ start: 400, end: 760, kind: 'homeoffice' }]
    })
    const entry = data.days['2026']!['2026-11-06']!
    const fixed = takeKindsEntry(entry, d.fix!.kind === 'takeKinds' ? d.fix!.changes : [])
    expect(fixed.intervals.map((x) => x.kind)).toEqual(['homeoffice', 'homeoffice'])
    expect(fixed.note).toBe('kept')
    expect(fixed.intervals.map((x) => [x.start, x.end])).toEqual([
      [400, 760],
      [800, 840]
    ])
  })

  it('a doctor’s visit counted as office is credited the same, so it is kind-only too', () => {
    const data = appData((days) =>
      replaceDay(
        days,
        '2026-11-04',
        dayEntry('2026-11-04', [
          iv('07:05', '08:00'),
          iv('08:00', '08:30'),
          iv('08:30', '12:15'),
          iv('13:30', '16:30', 'homeoffice')
        ])
      )
    )
    expect(day(check(data), '2026-11-04').fix?.kind).toBe('takeKinds')
  })

  it('flextime where SAP has home office changes the credited time: a normal difference', () => {
    const data = appData((days) =>
      replaceDay(
        days,
        '2026-11-09',
        dayEntry('2026-11-09', [iv('08:30', '09:15', 'flextime'), iv('09:15', '17:45', 'flextime')])
      )
    )
    const d = day(check(data), '2026-11-09')
    expect(d.diffs.map((x) => x.kind)).toEqual(['intervalKind', 'credited'])
    expect(d.fix?.kind).toBe('takeTimes')
  })
})

describe('compareStatement - time cut by the frame time ("Ist.o.pRZ")', () => {
  const statement = parseSapStatement(STATEMENT_FIXTURE)
  const sapDay = (date: string) =>
    statement.periods.flatMap((p) => p.days).find((d) => d.date === date)!

  it('derives SAP’s cut: Ist.o.pRZ - (Ist.Z. - doctor’s visit)', () => {
    expect(sapFrameCutHc(sapDay('2026-11-04'))).toBe(0)
    expect(sapFrameCutHc(sapDay('2026-11-06'))).toBe(9)
    expect(sapFrameCutHc(sapDay('2026-11-02'))).toBe(0)
    expect(sapFrameCutHc(sapDay('2026-11-05'))).toBeNull()
  })

  it('sums the cut per period; SAP’s separate rounding (0,09 vs 0,08) is within the tolerance', () => {
    const [oct, nov] = check(appData())
    expect(oct!.frameCut).toEqual({ appHc: 0, sapHc: 0, differs: false })
    expect(nov!.frameCut).toEqual({ appHc: 8, sapHc: 9, differs: false })
  })

  it('explains a credited gap with SAP cutting more', () => {
    const text = STATEMENT_FIXTURE.replace('4,50   6,58   6,67   2,08', '4,50   6,33   6,67   1,83')
    const d = day(check(appData(), text), '2026-11-06')
    expect(d.diffs).toEqual([
      { kind: 'credited', appHc: 658, sapHc: 633 },
      { kind: 'frameCut', appHc: 8, sapHc: 34 }
    ])
    expect(d.fix?.kind).toBe('takeValue')
    expect(check(appData(), text)[1]!.frameCut).toEqual({ appHc: 8, sapHc: 34, differs: true })
  })

  it('leaves out a day with a taken-over value (settled) and a statement without the column', () => {
    const data = appData((days) =>
      days.map((d) => (d.date === '2026-11-06' ? { ...d, workedOverrideHc: 658 } : d))
    )
    expect(check(data)[1]!.frameCut).toEqual({ appHc: 0, sapHc: 0, differs: false })
    const noColumn = parseSapStatement(STATEMENT_FIXTURE)
    for (const p of noColumn.periods) for (const d of p.days) d.workedUncutHc = null
    const nov = compareStatement(appData(), noColumn, TODAY)[1]!
    expect(nov.frameCut).toEqual({ appHc: 8, sapHc: null, differs: false })
  })
})
