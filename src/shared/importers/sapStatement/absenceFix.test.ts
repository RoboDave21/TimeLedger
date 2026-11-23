import { describe, expect, it } from 'vitest'
import { dayEntry, iv, withDays } from '../../demo'
import type { AppData, DayEntry, IsoDate } from '../../types'
import type { PeriodCheck } from './checkTypes'
import { appData, check, day, replaceDay } from './compareTestData'
import { takeAbsenceEntry, takeAllAbsences } from './fixes'
import { STATEMENT_FIXTURE } from './statementFixture'

/**
 * "Take absence from SAP": SAP shows a whole-day absence (vacation, sick,
 * flextime day, another credited label), TimeLedger none or another one.
 * After the fix the day compares equal.
 */

const without =
  (...dates: IsoDate[]) =>
  (days: DayEntry[]): DayEntry[] =>
    dates.reduce((list, date) => replaceDay(list, date, null), days)

/** Applies the day's "take absence" fix to the data (as the store does). */
function applyFix(data: AppData, checks: PeriodCheck[], date: IsoDate): AppData {
  const fix = day(checks, date).fix
  if (fix?.kind !== 'takeAbsence') throw new Error(`no take-absence fix on ${date}`)
  return withDays(data, [takeAbsenceEntry(date, data.days['2026']?.[date], fix.type)])
}

const DIENSTREISE = '      10  Dienstreis                      8,50   8,50          0,00 '

/** 10.11. as a flextime day in SAP ("Zeitausgle", nothing credited, flextime -8,50). */
const FLEX_DAY = STATEMENT_FIXTURE.replace(
  DIENSTREISE,
  '      10  Zeitausgle                      8,50   0,00          8,50-'
)

describe('take absence from SAP', () => {
  it('the fixture has the lines the tests change', () => {
    expect(STATEMENT_FIXTURE).toContain(DIENSTREISE)
  })

  it('a vacation day empty in TimeLedger gets vacation and then agrees', () => {
    const data = appData(without('2026-10-28'))
    const before = check(data)
    const d = day(before, '2026-10-28')
    expect(d.diffs.map((x) => x.kind)).toEqual(['dayKind', 'credited', 'flextime'])
    expect(d.fix).toEqual({ kind: 'takeAbsence', type: 'vacation' })
    expect(before[0]!.balances.vacation.differs).toBe(true)
    const after = check(applyFix(data, before, '2026-10-28'))
    expect(day(after, '2026-10-28').differs).toBe(false)
    expect(after[0]!.balances.vacation.differs).toBe(false)
  })

  it('a sick day entered as vacation becomes sick and then agrees', () => {
    const vacation = dayEntry('2026-11-05', [], { absence: { type: 'vacation' } })
    const data = appData((days) => replaceDay(days, '2026-11-05', vacation))
    const before = check(data)
    expect(day(before, '2026-11-05').fix).toEqual({ kind: 'takeAbsence', type: 'sick' })
    expect(day(check(applyFix(data, before, '2026-11-05')), '2026-11-05').differs).toBe(false)
  })

  it('a flextime day empty in TimeLedger gets flextime off and then agrees', () => {
    const data = appData(without('2026-11-10'))
    const before = check(data, FLEX_DAY)
    const d = day(before, '2026-11-10')
    expect(d.diffs[0]).toMatchObject({ kind: 'dayKind', sap: 'flextime', app: 'none' })
    expect(d.fix).toEqual({ kind: 'takeAbsence', type: 'flextime' })
    const after = day(check(applyFix(data, before, '2026-11-10'), FLEX_DAY), '2026-11-10')
    expect(after.differs).toBe(false)
    expect(after.figure).toMatchObject({ appHc: 0, sapHc: 0 })
  })

  it('another label SAP credits with its target ("Dienstreis") becomes other paid absence', () => {
    const data = appData(without('2026-11-10'))
    const before = check(data)
    expect(day(before, '2026-11-10').fix).toEqual({ kind: 'takeAbsence', type: 'otherPaid' })
    expect(day(check(applyFix(data, before, '2026-11-10')), '2026-11-10').differs).toBe(false)
  })

  it('another label SAP does not credit fully is left to the user', () => {
    const text = STATEMENT_FIXTURE.replace(
      DIENSTREISE,
      '      10  Dienstreis                      8,50   0,00          8,50-'
    )
    const d = day(check(appData(without('2026-11-10')), text), '2026-11-10')
    expect(d.fix).toBeNull()
    expect(d.noFix).toBe('openDay')
  })

  it('"take all absences" fixes every such day of a period, and the period then agrees', () => {
    const data = appData(without('2026-11-05', '2026-11-10'))
    const all = takeAllAbsences(check(data)[1]!)
    expect(all).toEqual([
      { date: '2026-11-05', type: 'sick' },
      { date: '2026-11-10', type: 'otherPaid' }
    ])
    const fixed = withDays(
      data,
      all.map((a) => takeAbsenceEntry(a.date, data.days['2026']?.[a.date], a.type))
    )
    expect(check(fixed)[1]!.days.filter((d) => d.differs)).toEqual([])
  })

  it('a day with clock times in TimeLedger is not overwritten: the row asks to open the day', () => {
    const worked = dayEntry('2026-10-28', [iv('08:00', '12:00')])
    const data = appData((days) => replaceDay(days, '2026-10-28', worked))
    const checks = check(data)
    const d = day(checks, '2026-10-28')
    expect(d.diffs[0]).toMatchObject({ kind: 'notInSap' })
    expect(d.fix).toBeNull()
    expect(d.noFix).toBe('openDay')
    expect(takeAllAbsences(checks[0]!)).toEqual([])
  })

  it('keeps project hours and the note, drops a taken-over worked value', () => {
    const entry = dayEntry('2026-10-28', [], {
      allocations: [{ projectId: 'p1', hc: 400 }],
      note: 'kept',
      workedOverrideHc: 300,
      absence: { type: 'sick', hc: 200 }
    })
    expect(takeAbsenceEntry('2026-10-28', entry, 'vacation')).toEqual({
      date: '2026-10-28',
      intervals: [],
      allocations: [{ projectId: 'p1', hc: 400 }],
      note: 'kept',
      absence: { type: 'vacation' }
    })
    expect(takeAbsenceEntry('2026-10-28', undefined, 'sick')).toEqual({
      date: '2026-10-28',
      intervals: [],
      allocations: [],
      absence: { type: 'sick' }
    })
  })
})
