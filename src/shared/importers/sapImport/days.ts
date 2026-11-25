import { getDayEntry, makeDayContext } from '../../rules/context'
import { computeDay } from '../../rules/dayComputation'
import type { AppData, DayEntry, IsoDate } from '../../types'
import { compareDay } from '../sapStatement/compareDay'
import { fillDay } from './dayFill'
import type { ImportSource } from './source'
import type { DayOutcome, RuleDifference } from './types'

/**
 * One outcome per statement day. A date with any data in TimeLedger is never
 * changed - it is compared like the SAP check does (`compareDay`) and counted
 * as agreeing or differing. So is every date from `protectedFrom` on
 * (TimeLedger's own flextime period: filling a day there would change its
 * balances). Planned ("vorläufige") days and days with a parser warning are
 * skipped; every other date is filled (`dayFill.ts`).
 */

/** Anything stored for the day (clock times, absence, value, project hours or a note). */
export function hasAnyData(entry: DayEntry | undefined): boolean {
  if (!entry) return false
  return (
    entry.intervals.length > 0 ||
    entry.absence !== undefined ||
    entry.workedOverrideHc !== undefined ||
    entry.allocations.length > 0 ||
    (entry.note ?? '') !== ''
  )
}

export interface DayPlan {
  days: DayOutcome[]
  ruleDifferences: RuleDifference[]
}

/**
 * `data` must already hold the holidays as they will be after the import
 * (they set the targets the comparison uses).
 */
export function planDays(
  data: AppData,
  source: ImportSource,
  protectedFrom: IsoDate | null,
  today: IsoDate
): DayPlan {
  const ctx = makeDayContext(data, today)
  const days: DayOutcome[] = []
  const ruleDifferences: RuleDifference[] = []
  for (const [date, src] of source.days) {
    const { day: sap } = src
    if (sap.provisional) {
      days.push({ kind: 'skipped', date, reason: 'provisional' })
      continue
    }
    const entry = getDayEntry(data, date)
    const inOwnPeriod = protectedFrom !== null && date >= protectedFrom
    if (hasAnyData(entry) || inOwnPeriod) {
      const check = compareDay({
        date,
        sap,
        entry,
        day: computeDay(date, entry, ctx),
        transferHc: src.transferHc,
        coreViolationHc: src.coreViolationHc,
        ctx
      })
      days.push({ kind: 'existing', date, differs: check.differs })
      continue
    }
    if (src.warned) {
      days.push({ kind: 'skipped', date, reason: 'warning' })
      continue
    }
    const { outcome, rule } = fillDay(sap, ctx, src.coreViolationHc)
    days.push(outcome)
    if (rule) ruleDifferences.push(rule)
  }
  return { days, ruleDifferences }
}

/** The entries the plan writes (filled days only), by date. */
export function filledEntries(days: readonly DayOutcome[]): DayEntry[] {
  const out: DayEntry[] = []
  for (const d of days) if (d.kind === 'times' || d.kind === 'absence') out.push(d.entry)
  return out
}
