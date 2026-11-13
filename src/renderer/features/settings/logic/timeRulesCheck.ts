/**
 * Checks of the time rules before they are saved. A field change is applied
 * to a copy of the rules first; if that copy has a problem the change is
 * marked in the field and not saved.
 */
import type { Minutes, TimeRules } from '@shared/types'

export type TimeRulesProblem = 'frameOrder' | 'windowOrder' | 'breakRange' | 'breakAfterRange'

/** Longest minimum break that can be entered (minutes). */
export const MAX_BREAK_MIN: Minutes = 240
/** Longest "break applies after" (minutes): 16 hours. */
export const MAX_BREAK_AFTER_MIN: Minutes = 16 * 60

export function checkTimeRules(rules: TimeRules): TimeRulesProblem[] {
  const problems: TimeRulesProblem[] = []
  if (rules.frameStart !== null && rules.frameEnd !== null && rules.frameStart >= rules.frameEnd)
    problems.push('frameOrder')
  if (rules.breakWindowStart >= rules.breakWindowEnd) problems.push('windowOrder')
  if (rules.minBreakByWeekday.some((m) => !Number.isInteger(m) || m < 0 || m > MAX_BREAK_MIN))
    problems.push('breakRange')
  if (
    !Number.isInteger(rules.breakAppliesAfter) ||
    rules.breakAppliesAfter < 0 ||
    rules.breakAppliesAfter > MAX_BREAK_AFTER_MIN
  )
    problems.push('breakAfterRange')
  return problems
}
