/**
 * The worked example of the Time rules section ("07:45 - 16:23 without a
 * break -> 8.13 h credited"), computed with the real rule functions so it
 * always follows the current values.
 */
import { analyzeIntervals } from '@shared/rules'
import type { ClockMinutes, Hc, Minutes, TimeRules, WeekdayIndex } from '@shared/types'
import { minutesToHc } from '@shared/util'

export interface WorkedExample {
  /** The weekday the example uses: the first one with a break rule (else Monday). */
  weekday: WeekdayIndex
  start: ClockMinutes
  end: ClockMinutes
  /** end - start */
  clockedMin: Minutes
  /** Minutes outside the frame time. */
  frameCutMin: Minutes
  /** Missing break deducted. */
  breakDeductMin: Minutes
  creditedHc: Hc
}

export const EXAMPLE_START: ClockMinutes = 7 * 60 + 45 // 07:45
export const EXAMPLE_END: ClockMinutes = 16 * 60 + 23 // 16:23

export function workedExample(
  rules: TimeRules,
  start: ClockMinutes = EXAMPLE_START,
  end: ClockMinutes = EXAMPLE_END
): WorkedExample {
  const found = rules.minBreakByWeekday.findIndex((m) => m > 0)
  const weekday = (found < 0 ? 0 : found) as WeekdayIndex
  const a = analyzeIntervals(
    [{ start, end, kind: 'office' }],
    rules,
    rules.minBreakByWeekday[weekday]
  )
  return {
    weekday,
    start,
    end,
    clockedMin: end - start,
    frameCutMin: a.frameCutMin,
    breakDeductMin: a.breakDeductMin,
    creditedHc: minutesToHc(a.grossMin - a.breakDeductMin)
  }
}
