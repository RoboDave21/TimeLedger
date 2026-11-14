import type { DayEntry, Hc, IsoDate, StatementTransfer, TimeInterval } from '../../types'
import type { MissingPayout, PeriodCheck } from './checkTypes'

/**
 * What the fixes of the SAP check write. Nothing is written automatically:
 * the store applies these when the user clicks, one undo step each.
 */

/** "Take times from SAP": replaces the day's clock intervals; project hours, absence, note stay. */
export function takeTimesEntry(
  date: IsoDate,
  entry: DayEntry | undefined,
  intervals: readonly TimeInterval[]
): DayEntry {
  const copy = intervals.map((iv) => ({ ...iv }))
  return entry ? { ...entry, intervals: copy } : { date, intervals: copy, allocations: [] }
}

/** Every "take times" fix of a period, for "Take all times". */
export function takeAllTimes(check: PeriodCheck): { date: IsoDate; intervals: TimeInterval[] }[] {
  const out: { date: IsoDate; intervals: TimeInterval[] }[] = []
  for (const day of check.days) {
    if (day.differs && day.fix?.kind === 'takeTimes')
      out.push({ date: day.date, intervals: day.fix.intervals })
  }
  return out
}

/** "Take over as flextime correction": a flextime adjustment of the transfer's date and amount. */
export function transferCorrection(t: StatementTransfer): { date: IsoDate; hc: Hc; note: string } {
  return { date: t.from, hc: t.hc, note: t.text }
}

/**
 * "Cancel the payout for this month": SAP booked no payout at a month end the
 * setting deducts, so a correction of +hours on that date undoes it for that
 * month only. The note is written by the screen (in the user's language).
 */
export function payoutCancelCorrection(
  missing: MissingPayout,
  note: string
): { date: IsoDate; hc: Hc; note: string } {
  return { date: missing.date, hc: missing.hc, note }
}
