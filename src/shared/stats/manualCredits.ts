import type { DayComputed } from '../rules/dayComputation'
import type { RuleMinutes } from '../rules/manualCredit'
import type { Hc, IsoDate, Minutes } from '../types'

/**
 * Time credited by hand ("Credited by you", "Von dir angerechnet") of a
 * period: the days where the owner credited minutes a rule took (before the
 * frame start, after the frame end, the break), with what each rule's credit
 * is and what it adds to Worked. Shown as a quiet line in the Timesheet
 * month panel that opens the list of days. Days with a taken-over value are
 * not included (the time system's value counts there).
 */

export interface ManualCreditDay {
  date: IsoDate
  /** Credited minutes per rule. */
  byRule: RuleMinutes
  minutes: Minutes
  /** What the credit adds to the day's Worked (`manualCreditHc`). */
  hc: Hc
}

export interface ManualCreditSummary {
  days: ManualCreditDay[]
  /** Sum of the days' hours, so the rows add up to it exactly. */
  totalHc: Hc
}

export const NO_MANUAL_CREDITS: ManualCreditSummary = { days: [], totalHc: 0 }

export function collectManualCredits(days: readonly DayComputed[]): ManualCreditSummary {
  const out: ManualCreditDay[] = []
  let totalHc = 0
  for (const d of days) {
    if (d.manualCreditMin <= 0) continue
    out.push({
      date: d.date,
      byRule: d.manualCreditByRule,
      minutes: d.manualCreditMin,
      hc: d.manualCreditHc
    })
    totalHc += d.manualCreditHc
  }
  if (out.length === 0) return NO_MANUAL_CREDITS
  out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
  return { days: out, totalHc }
}
