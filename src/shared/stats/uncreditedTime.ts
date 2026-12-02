import { joinTouching } from '../rules/clockRanges'
import { getDayEntry } from '../rules/context'
import type { DayComputed } from '../rules/dayComputation'
import { isCreditedKind } from '../rules/intervals'
import type { AppData, ClockRange, Hc, IsoDate, Minutes, TimeInterval } from '../types'
import { minutesToHc } from '../util/hc'

/**
 * "Uncredited time" ("Gestrichene Zeit") of a period: work clocked before the
 * frame start or after the frame end, which the time system does not credit.
 * It is not the break deduction (that is normal and never collected here).
 * The owner can raise these days with HR, so the list says which days, what
 * was clocked, which pieces were cut and how much. A day with worked hours
 * taken from the time system (workedOverrideHc) counts as settled and is left out (DayComputed.uncreditedMin).
 * Minutes credited by hand ("Credited by you") no longer count as uncredited:
 * such a day stays in the list with `creditedMin` (so the list can take the
 * credit back), its `minutes` are what is still uncredited.
 * The numbers come from the day rules (DayComputed.frameCutPieces), the same
 * computation as the day panel's note.
 */

export interface UncreditedDay {
  date: IsoDate
  /** The day's clocked work intervals (office, home office, doctor's visit), sorted. */
  clocked: ClockRange[]
  /** The cut pieces, touching ones joined. */
  pieces: ClockRange[]
  /** Minutes still uncredited (the cut minutes less those credited by hand). */
  minutes: Minutes
  /** Cut minutes credited by hand (before the frame start and after its end). */
  creditedMin: Minutes
  /** What the frame cut before its start and after its end (for "Credit"). */
  cut: { frameStart: Minutes; frameEnd: Minutes }
  /** minutes as hours (rounded like every day figure) */
  hc: Hc
}

export interface UncreditedSummary {
  /** Days with uncredited time, by date. */
  days: UncreditedDay[]
  /** Sum of the days' hours (still uncredited), so the rows of a list add up to it exactly. */
  totalHc: Hc
  totalMin: Minutes
}

export const NO_UNCREDITED: UncreditedSummary = { days: [], totalHc: 0, totalMin: 0 }

/** Clocked work intervals of a day (credited kinds, closed), sorted. */
export function clockedWork(intervals: readonly TimeInterval[]): ClockRange[] {
  return intervals
    .flatMap((iv) =>
      iv.end !== null && iv.end > iv.start && isCreditedKind(iv.kind)
        ? [{ start: iv.start, end: iv.end }]
        : []
    )
    .sort((a, b) => a.start - b.start || a.end - b.end)
}

/**
 * Collects the uncredited time of computed days. `intervalsOf` gives a day's
 * stored intervals (for the "clocked" column).
 */
export function collectUncredited(
  days: readonly DayComputed[],
  intervalsOf: (date: IsoDate) => readonly TimeInterval[]
): UncreditedSummary {
  const out: UncreditedDay[] = []
  let totalHc = 0
  let totalMin = 0
  for (const d of days) {
    const creditedMin = d.manualCreditByRule.frameStart + d.manualCreditByRule.frameEnd
    if (d.uncreditedMin <= 0 && creditedMin <= 0) continue
    const hc = minutesToHc(d.uncreditedMin)
    out.push({
      date: d.date,
      clocked: clockedWork(intervalsOf(d.date)),
      pieces: joinTouching(d.frameCutPieces),
      minutes: d.uncreditedMin,
      creditedMin,
      cut: { frameStart: d.ruleTakenMin.frameStart, frameEnd: d.ruleTakenMin.frameEnd },
      hc
    })
    totalHc += hc
    totalMin += d.uncreditedMin
  }
  if (out.length === 0) return NO_UNCREDITED
  out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
  return { days: out, totalHc, totalMin }
}

/** The same for days of the stored data (the intervals are looked up there). */
export function uncreditedOf(data: AppData, days: readonly DayComputed[]): UncreditedSummary {
  return collectUncredited(days, (date) => getDayEntry(data, date)?.intervals ?? [])
}
