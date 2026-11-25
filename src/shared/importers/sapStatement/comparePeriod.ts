import { addDays } from '../../calendar/dates'
import { entriesInRange, getDayEntry, makeDayContext } from '../../rules/context'
import { computeDay } from '../../rules/dayComputation'
import { flextimeBalance } from '../../rules/flextime'
import { vacationRemainingAt } from '../../rules/vacation'
import type { AppData, Hc, IsoDate, SapStatement, StatementPeriod } from '../../types'
import { minutesToHc } from '../../util/hc'
import type { BalancePair, DateSpan, DayCheck, DayDiff, PeriodCheck } from './checkTypes'
import { compareDay, TOLERANCE_HC } from './compareDay'
import { carryOverFix } from './fixes'
import { periodFrameCut } from './frameCut'
import { checkTransfers } from './payoutCheck'
import { isCoreTimeViolation } from './sections'

/**
 * A whole statement against the app: every period, its days, its balances
 * at the start and end, its transfers and core-time violations. Days before
 * the first day stored in TimeLedger are named, not compared; a period
 * without any stored day is not checked at all.
 */

/** The first date stored in the app (null when there are no days). */
export function firstStoredDate(data: AppData): IsoDate | null {
  let first: IsoDate | null = null
  for (const year of Object.values(data.days)) {
    for (const date of Object.keys(year)) if (first === null || date < first) first = date
  }
  return first
}

/** First, last and count of sorted dates, or null when there are none. */
function span(dates: IsoDate[]): DateSpan | null {
  if (dates.length === 0) return null
  return { from: dates[0]!, to: dates[dates.length - 1]!, count: dates.length }
}

function pair(appHc: Hc | null, sapHc: Hc | null): BalancePair {
  const differs = appHc !== null && sapHc !== null && Math.abs(appHc - sapHc) > TOLERANCE_HC
  return { appHc, sapHc, differs }
}

function sumByDate<T>(items: T[], date: (x: T) => IsoDate, hc: (x: T) => Hc): Map<IsoDate, Hc> {
  const map = new Map<IsoDate, Hc>()
  for (const x of items) map.set(date(x), (map.get(date(x)) ?? 0) + hc(x))
  return map
}

export function comparePeriod(
  data: AppData,
  period: StatementPeriod,
  first: IsoDate | null,
  today: IsoDate
): PeriodCheck {
  const { from, to } = period
  const stored = entriesInRange(data, from, to)
  const empty: PeriodCheck = {
    from,
    to,
    noAppData: true,
    before: null,
    notListed: null,
    days: [],
    balances: {
      flexStart: pair(null, null),
      flexEnd: pair(null, null),
      vacation: pair(null, null)
    },
    frameCut: pair(null, null),
    vacationFix: null,
    transfers: [],
    missingPayouts: [],
    coreViolations: []
  }
  if (first === null || stored.length === 0) return empty

  const ctx = makeDayContext(data, today)
  const transfers = sumByDate(
    period.transfers,
    (t) => t.from,
    (t) => t.hc
  )
  const violations = period.wageTypes.filter(isCoreTimeViolation)
  const coreByDate = sumByDate(
    violations,
    (w) => w.date,
    (w) => w.hc
  )

  // Planned days of a statement printed before the month end are never compared.
  const finalDays = period.days.filter((d) => !d.provisional)
  const skipped = finalDays.filter((d) => d.date < first)
  const sapByDate = new Map(finalDays.filter((d) => d.date >= first).map((d) => [d.date, d]))
  const dates = new Set(sapByDate.keys())
  // App days before the statement's first or after its last listed day (a statement
  // printed mid-period, a paste cut short) are named, not counted as differences.
  const listed = finalDays.map((d) => d.date)
  const firstListed = listed[0]
  const lastListed = listed[listed.length - 1]
  const notListed: IsoDate[] = []
  for (const entry of stored) {
    if (entry.date < first || !computeDay(entry.date, entry, ctx).hasTimeData) continue
    if (!firstListed || !lastListed || entry.date < firstListed || entry.date > lastListed)
      notListed.push(entry.date)
    else dates.add(entry.date)
  }
  const days: DayCheck[] = [...dates].sort().map((date) => {
    const entry = getDayEntry(data, date)
    return compareDay({
      date,
      sap: sapByDate.get(date) ?? null,
      entry,
      day: computeDay(date, entry, ctx),
      transferHc: transfers.get(date) ?? 0,
      coreViolationHc: coreByDate.get(date) ?? 0,
      ctx
    })
  })

  // Before the flextime start date the app keeps no balance to compare.
  const flexStarts = data.settings.flextime.startDate
  const flexAt = (date: IsoDate): Hc | null =>
    date < addDays(flexStarts, -1) ? null : flextimeBalance(data, date, today)

  const vacation = pair(vacationRemainingAt(data, to, today), period.vacationRemainingHc)

  return {
    from,
    to,
    noAppData: false,
    before: span(skipped.map((d) => d.date)),
    notListed: span(notListed),
    days,
    balances: {
      flexStart: pair(flexAt(addDays(from, -1)), period.flexStartHc),
      flexEnd: pair(flexAt(to), period.flexEndHc),
      vacation
    },
    frameCut: periodFrameCut(days),
    vacationFix: vacation.differs
      ? carryOverFix(data, to, period.vacationRemainingHc, today)
      : null,
    ...checkTransfers(data, period),
    coreViolations: violations.map((w) => {
      const gaps = computeDay(w.date, getDayEntry(data, w.date), ctx).coreGaps
      const gapMin = gaps.reduce((sum, g) => sum + (g.end - g.start), 0)
      return { date: w.date, hc: w.hc, appHint: gaps.length > 0, appGapHc: minutesToHc(gapMin) }
    })
  }
}

export function compareStatement(
  data: AppData,
  statement: SapStatement,
  today: IsoDate
): PeriodCheck[] {
  const first = firstStoredDate(data)
  return statement.periods.map((p) => comparePeriod(data, p, first, today))
}

/**
 * The days that differ now with their differences, per period (key `from|to`).
 * The screen keeps them, so a day fixed later still shows what was fixed.
 */
export function differingDays(checks: PeriodCheck[]): Record<string, Record<IsoDate, DayDiff[]>> {
  const out: Record<string, Record<IsoDate, DayDiff[]>> = {}
  for (const c of checks) {
    const days: Record<IsoDate, DayDiff[]> = {}
    for (const d of c.days) if (d.differs) days[d.date] = d.diffs
    out[`${c.from}|${c.to}`] = days
  }
  return out
}
