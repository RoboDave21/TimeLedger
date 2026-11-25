import { getDayEntry, makeDayContext, type DayContext } from '../rules/context'
import { findCreditReason, REASON_TOLERANCE_HC, type CreditReason } from '../rules/creditReason'
import type { DayComputed } from '../rules/dayComputation'
import type { AppData, ClockRange, DayEntry, Hc, IsoDate } from '../types'
import { clockedWork } from './uncreditedTime'

/**
 * Days that keep the value taken from the SAP time statement where it differs
 * from what the rules credit ("Von SAP anders angerechnet"): the rules' value,
 * SAP's value, the difference (SAP - rules) and the reason in figures
 * (`rules/creditReason.ts`). For past months SAP's value is binding; these
 * days carry the "SAP" mark in the Timesheet and can be reset in the day
 * panel. Values from the old Excel workbook and of unknown source are not
 * included. See docs/features/time-rules.md ("Days with SAP's value").
 */

export interface SapDifferenceDay {
  date: IsoDate
  /** The day's clocked work intervals, sorted. */
  clocked: ClockRange[]
  /** Worked hours by the rules (`ruleWorkedHc`). */
  rulesHc: Hc
  /** Worked hours taken from SAP (`workedHc`). */
  sapHc: Hc
  /** sapHc - rulesHc */
  diffHc: Hc
  reason: CreditReason
}

export interface SapDifferenceSummary {
  days: SapDifferenceDay[]
  /** Sum of the days' differences (SAP - rules). */
  totalHc: Hc
}

export const NO_SAP_DIFFERENCES: SapDifferenceSummary = { days: [], totalHc: 0 }

/** A day with SAP's taken-over value that differs from the rules, or null. */
export function sapDifferenceOf(
  day: DayComputed,
  entry: DayEntry | undefined,
  ctx: DayContext
): SapDifferenceDay | null {
  if (!entry || !day.isOverridden || day.overrideSource !== 'sapStatement') return null
  const diffHc = day.workedHc - day.ruleWorkedHc
  if (Math.abs(diffHc) <= REASON_TOLERANCE_HC) return null
  const reason = findCreditReason({
    date: day.date,
    entry,
    ctx,
    sapHc: day.workedHc + day.absenceCreditHc,
    coreViolationHc: entry.workedOverrideCoreTimeHc ?? 0
  })
  return {
    date: day.date,
    clocked: clockedWork(entry.intervals),
    rulesHc: day.ruleWorkedHc,
    sapHc: day.workedHc,
    diffHc,
    reason
  }
}

/** The days of a period with such a value, by date, and their total. */
export function collectSapDifferences(
  days: readonly DayComputed[],
  entryOf: (date: IsoDate) => DayEntry | undefined,
  context: DayContext | (() => DayContext)
): SapDifferenceSummary {
  // Most days have no SAP value: the context is only needed when one does.
  const candidates = days.filter((d) => d.isOverridden && d.overrideSource === 'sapStatement')
  if (candidates.length === 0) return NO_SAP_DIFFERENCES
  const ctx = typeof context === 'function' ? context() : context
  const out: SapDifferenceDay[] = []
  let totalHc = 0
  for (const d of candidates) {
    const diff = sapDifferenceOf(d, entryOf(d.date), ctx)
    if (!diff) continue
    out.push(diff)
    totalHc += diff.diffHc
  }
  if (out.length === 0) return NO_SAP_DIFFERENCES
  out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
  return { days: out, totalHc }
}

/** The same for days of the stored data. */
export function sapDifferencesOf(
  data: AppData,
  days: readonly DayComputed[],
  today: IsoDate
): SapDifferenceSummary {
  return collectSapDifferences(
    days,
    (date) => getDayEntry(data, date),
    () => makeDayContext(data, today)
  )
}
