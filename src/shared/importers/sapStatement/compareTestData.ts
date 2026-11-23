import { dayEntry, iv, testData, withDays } from '../../demo'
import type { AppData, DayEntry } from '../../types'
import type { DayCheck, PeriodCheck } from './checkTypes'
import { compareStatement } from './comparePeriod'
import { parseSapStatement } from './parse'
import { STATEMENT_FIXTURE } from './statementFixture'

/**
 * Test helpers for the comparison tests: the app data that matches the
 * fictitious statement fixture exactly, and shortcuts to check it.
 */

export const TODAY = '2026-12-05'

/** The app's days exactly as the fixture statement shows them. */
export function matchingDays(): DayEntry[] {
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

export function appData(change: (days: DayEntry[]) => DayEntry[] = (d) => d): AppData {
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

export function check(data: AppData, text = STATEMENT_FIXTURE): PeriodCheck[] {
  return compareStatement(data, parseSapStatement(text), TODAY)
}

export function day(checks: PeriodCheck[], date: string): DayCheck {
  const found = checks.flatMap((c) => c.days).find((d) => d.date === date)
  if (!found) throw new Error(`no check for ${date}`)
  return found
}

export const replaceDay = (days: DayEntry[], date: string, entry: DayEntry | null): DayEntry[] =>
  entry ? days.map((d) => (d.date === date ? entry : d)) : days.filter((d) => d.date !== date)
