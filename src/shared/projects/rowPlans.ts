/**
 * What a row action does across several week segments: a week row (one
 * segment) or a row of the "Whole month" card (every segment of the month).
 * Sums `planRowSwap` per segment - the same cells "Change project", "Clear
 * row" and "Remove row" touch: the segments' own days (this month's part of
 * a split week) and their week-level hours. With `to` null it is the plan of
 * removing the row: `movedHc` is what would be deleted, `bookedHc` what of it
 * is booked in SAP, `staysOn` the other month's days that keep their hours.
 */
import type { BookedIndex } from '../booking/booked'
import type { WeekSegment } from '../calendar/monthSegments'
import type { AppData, IsoDate } from '../types'
import { planRowSwap, type RowSwapPlan } from './rowSwap'

export interface RowPlanAcross extends RowSwapPlan {
  /** Segment starts in which the row has hours (they move or go). */
  weeks: IsoDate[]
}

export function planRowAcross(
  data: AppData,
  segments: readonly WeekSegment[],
  from: string,
  to: string | null,
  booked: BookedIndex
): RowPlanAcross {
  const out: RowPlanAcross = {
    dates: [],
    dayHc: 0,
    weekHc: 0,
    movedHc: 0,
    hasNotes: false,
    bookedHc: 0,
    targetHc: 0,
    staysOn: [],
    weeks: []
  }
  for (const segment of segments) {
    const plan = planRowSwap(data, segment, from, to, booked)
    out.dates.push(...plan.dates)
    out.dayHc += plan.dayHc
    out.weekHc += plan.weekHc
    out.movedHc += plan.movedHc
    out.hasNotes ||= plan.hasNotes
    out.bookedHc += plan.bookedHc
    out.targetHc += plan.targetHc
    // A month's split weeks: the neighbouring month's days are never part of another segment here.
    out.staysOn.push(...plan.staysOn.filter((d) => !out.staysOn.includes(d)))
    if (plan.movedHc > 0) out.weeks.push(segment.range.from)
  }
  return out
}
