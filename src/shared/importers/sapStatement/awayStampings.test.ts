import { describe, expect, it } from 'vitest'
import { eachDay } from '../../calendar/dates'
import { dayEntry, iv, testData, withDays } from '../../demo'
import { statementDay } from '../../demo/demoSapDay'
import { getDayEntry, makeDayContext } from '../../rules/context'
import { computeDay } from '../../rules/dayComputation'
import type { AppData, DayEntry, SapStatement, StatementDay } from '../../types'
import { compareStatement } from './comparePeriod'
import { takeKindsEntry, takeTimesEntry } from './fixes'
import { sapFrameCutHc } from './frameCut'
import { stampingKind } from './tokens'

/**
 * Part of a day as vacation or sick leave in SAP's stampings ("12:00-16:15
 * Urlaub"): read as the vacation / sick interval kind, left out of SAP's frame
 * cut like a doctor's visit, and never counted twice when taken over.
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

const vacationDay = dayEntry(MON, [iv('07:45', '12:00'), iv('12:00', '16:15', 'vacation')])

describe('vacation / sick stampings in the SAP check', () => {
  it('reads "Urlaub" and "Krank..." stampings as vacation / sick intervals', () => {
    expect(stampingKind('Urlaub')).toBe('vacation')
    expect(stampingKind('Krank')).toBe('sick')
    expect(stampingKind('Krankenst.')).toBe('sick')
  })

  it('a day recorded the same way agrees, and the stamping is no frame cut', () => {
    const app = data([vacationDay])
    const statement = statementOf(app)
    const sap = statement.periods[0]!.days.find((d) => d.date === MON)!
    expect(sap.stampings.map((s) => s.kind)).toEqual(['office', 'vacation'])
    expect(sapFrameCutHc(sap)).toBe(0)
    const day = compareStatement(app, statement, TODAY)[0]!.days.find((d) => d.date === MON)!
    expect(day.differs).toBe(false)
  })

  it('taking SAP’s times replaces a part-day vacation of hours: vacation counts once', () => {
    const sapData = data([vacationDay])
    const hoursOnly = dayEntry(MON, [iv('07:45', '12:00')], {
      absence: { type: 'vacation', hc: 425 },
      note: 'kept'
    })
    const app = data([hoursOnly])
    const day = compareStatement(app, statementOf(sapData), TODAY)[0]!.days.find(
      (d) => d.date === MON
    )!
    expect(day.fix?.kind).toBe('takeTimes')
    const fixed = takeTimesEntry(
      MON,
      hoursOnly,
      day.fix!.kind === 'takeTimes' ? day.fix!.intervals : []
    )
    expect(fixed.absence).toBeUndefined()
    expect(fixed.note).toBe('kept')
    const ctx = makeDayContext(app, TODAY)
    expect(computeDay(MON, fixed, ctx).vacationHc).toBe(425)
  })

  it('keeps a part-day absence that SAP’s times do not hold, and one of another kind', () => {
    const sick = dayEntry(MON, [iv('07:45', '12:00')], { absence: { type: 'sick', hc: 100 } })
    const intervals = [iv('07:45', '12:00'), iv('12:00', '16:15', 'vacation')]
    expect(takeTimesEntry(MON, sick, intervals).absence).toEqual({ type: 'sick', hc: 100 })
    const whole = dayEntry(MON, [], { absence: { type: 'vacation' } })
    expect(takeTimesEntry(MON, whole, intervals).absence).toEqual({ type: 'vacation' })
  })

  it('taking kinds does not double a part-day sick leave either', () => {
    const entry = dayEntry(MON, [iv('07:45', '12:00'), iv('12:00', '14:00')], {
      absence: { type: 'sick', hc: 200 }
    })
    const fixed = takeKindsEntry(entry, [{ start: 720, end: 840, kind: 'sick' }])
    expect(fixed.intervals.map((x) => x.kind)).toEqual(['office', 'sick'])
    expect(fixed.absence).toBeUndefined()
  })
})
