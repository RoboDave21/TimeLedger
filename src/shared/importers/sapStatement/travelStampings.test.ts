import { describe, expect, it } from 'vitest'
import { eachDay } from '../../calendar/dates'
import { dayEntry, iv, testData, withDays } from '../../demo'
import { statementDay } from '../../demo/demoSapDay'
import { getDayEntry, makeDayContext } from '../../rules/context'
import { computeDay } from '../../rules/dayComputation'
import type { AppData, DayEntry, SapStatement, StatementDay } from '../../types'
import { compareStatement } from './comparePeriod'
import { stampingIntervals } from './dayFix'
import { sapFrameCutHc } from './frameCut'

/**
 * Business trip, passive travel time and training in the SAP check: SAP's
 * labels become the interval kinds of the same name, passive travel is left
 * out of SAP's frame cut ("Ist.o.pRZ" = without passive travel time), and a
 * whole day labelled as training becomes a whole day of training.
 */

const TODAY = '2026-12-05'
const FROM = '2026-11-02'
const TO = '2026-11-06'
const MON = '2026-11-02'

/** A statement that shows exactly the given app data (as SAP would print it). */
function statementOf(data: AppData): SapStatement {
  const ctx = makeDayContext(data, TODAY)
  const days: StatementDay[] = []
  for (const date of eachDay({ from: FROM, to: TO })) {
    const entry = getDayEntry(data, date)
    const sd = statementDay(date, entry, computeDay(date, entry, ctx))
    if (sd) days.push(sd)
  }
  const period = {
    from: FROM,
    to: TO,
    days,
    flexStartHc: null,
    flexEndHc: null,
    vacationRemainingHc: null,
    transfers: [],
    wageTypes: []
  }
  return { periods: [period], warnings: [] }
}

const data = (entries: DayEntry[]): AppData => withDays(testData(TODAY), entries)
const checkDay = (app: AppData, statement: SapStatement) =>
  compareStatement(app, statement, TODAY)[0]!.days.find((d) => d.date === MON)!

/** Train before the frame start (06:20), site work, train back after 19:00. */
const tripDay = dayEntry(MON, [
  iv('06:20', '07:55', 'passiveTravel'),
  iv('08:00', '12:00', 'businessTrip'),
  iv('12:30', '17:15', 'businessTrip'),
  iv('17:20', '19:30', 'passiveTravel')
])

describe('business trip and passive travel time in the SAP check', () => {
  it('a day recorded the same way agrees; SAP’s cut matches TimeLedger’s uncredited time', () => {
    const app = data([tripDay])
    const statement = statementOf(app)
    const sap = statement.periods[0]!.days.find((d) => d.date === MON)!
    expect(sap.stampings.map((s) => s.kind)).toEqual([
      'passiveTravel',
      'businessTrip',
      'businessTrip',
      'passiveTravel'
    ])
    const day = checkDay(app, statement)
    expect(day.differs).toBe(false)
    expect(day.frameCut).toEqual({ appHc: 92, sapHc: 92 })
    expect(sapFrameCutHc(sap)).toBe(92)
  })

  it('"Take times" writes the new kinds; old office lines with the label differ only in kind', () => {
    const statement = statementOf(data([tripDay]))
    const sap = statement.periods[0]!.days.find((d) => d.date === MON)!
    expect(stampingIntervals(sap).map((i) => i.kind)).toEqual(tripDay.intervals.map((i) => i.kind))
    // Taken over before the kinds existed: office with the label as note.
    const old = dayEntry(
      MON,
      tripDay.intervals.map((i) => ({ ...i, kind: 'office' as const, note: 'Dienstreis' }))
    )
    const day = checkDay(data([old]), statement)
    expect(day.diffs.every((d) => d.kind === 'intervalKind')).toBe(true)
    expect(day.fix?.kind).toBe('takeKinds')
  })
})

describe('a whole day of training in the SAP check', () => {
  const training = dayEntry(MON, [], { absence: { type: 'training' } })

  it('agrees with a whole day of training in TimeLedger', () => {
    const app = data([training])
    expect(checkDay(app, statementOf(app)).differs).toBe(false)
  })

  it('an empty day in TimeLedger gets "take absence": a whole day of training', () => {
    // Days before the first day stored in TimeLedger are not checked: Monday is worked.
    const tue = '2026-11-03'
    const worked = dayEntry(MON, [iv('08:00', '12:00'), iv('12:30', '17:00')])
    const statement = statementOf(data([worked, { ...training, date: tue }]))
    const sap = statement.periods[0]!.days.find((d) => d.date === tue)!
    expect(sap).toMatchObject({ wholeDay: 'other', labelKinds: ['training'], creditedHc: 850 })
    const day = compareStatement(data([worked]), statement, TODAY)[0]!.days.find(
      (d) => d.date === tue
    )!
    expect(day.fix).toEqual({ kind: 'takeAbsence', type: 'training' })
  })
})
