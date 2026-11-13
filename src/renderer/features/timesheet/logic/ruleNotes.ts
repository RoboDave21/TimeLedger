/**
 * Plain-language sentences about what the time rules did to a day: the break
 * ("No break clocked - 30 min deducted automatically") and the frame time
 * ("13 min after 19:00 not credited"). Shown in the day panel, the day
 * tooltip and the small break icon of the day header.
 * See docs/features/time-rules.md (rules 3-5).
 */
import { WEEKDAY_LONG } from '@shared/calendar'
import { isCreditedKind, type DayComputed } from '@shared/rules'
import type { Minutes, TimeInterval, TimeRules } from '@shared/types'
import { formatClock } from '@shared/util'

/** 'info' when the rule cost credited time (worth noticing), 'quiet' otherwise. */
export type RuleNoteTone = 'info' | 'quiet'

export interface RuleNote {
  text: string
  tone: RuleNoteTone
}

/** "13 min", "1 h", "1 h 15 min". */
export function minutesText(min: Minutes): string {
  if (min < 60) return `${min} min`
  const h = Math.floor(min / 60)
  const rest = min % 60
  return rest === 0 ? `${h} h` : `${h} h ${rest} min`
}

/** Closed intervals with end after start (the ones the rules use). */
function validIntervals(intervals: readonly TimeInterval[]): { start: number; end: number }[] {
  return intervals.flatMap((iv) =>
    iv.end !== null && iv.end > iv.start ? [{ start: iv.start, end: iv.end }] : []
  )
}

/**
 * What happened with the break on this day, or null when there is nothing to
 * say (no clocked time). `intervals` are the day's stored intervals.
 */
export function breakNote(
  day: DayComputed,
  rules: TimeRules,
  intervals: readonly TimeInterval[]
): RuleNote | null {
  if (day.grossMin === 0) return null
  const minBreak = rules.minBreakByWeekday[day.weekday] ?? 0
  const taken = day.breakTakenMin
  const deducted = day.breakDeductMin
  if (minBreak === 0) {
    return { text: `No break rule on ${WEEKDAY_LONG[day.weekday]}s`, tone: 'quiet' }
  }
  if (deducted > 0) {
    const partial = deducted < minBreak - taken
    const limit = partial ? ` (only the time over ${minutesText(rules.breakAppliesAfter)})` : ''
    if (taken > 0) {
      return {
        text: `Break of ${minutesText(taken)} was too short - ${minutesText(deducted)} deducted (minimum ${minutesText(minBreak)})${limit}`,
        tone: 'info'
      }
    }
    // Gaps outside the break window do not count: say where the break must be.
    const window = `${formatClock(rules.breakWindowStart)} and ${formatClock(rules.breakWindowEnd)}`
    const what =
      validIntervals(intervals).length > 1 ? `No break between ${window}` : 'No break clocked'
    return {
      text: `${what} - ${minutesText(deducted)} deducted automatically${limit}`,
      tone: 'info'
    }
  }
  if (taken >= minBreak) {
    return { text: `Break of ${minutesText(taken)} - nothing deducted`, tone: 'quiet' }
  }
  return {
    text: `Under ${minutesText(rules.breakAppliesAfter)} - no break deducted`,
    tone: 'quiet'
  }
}

/**
 * Credited work outside the frame time, split into before the frame start
 * and after the frame end: "13 min after 19:00 not credited". Empty when
 * nothing was cut.
 */
export function frameCutNotes(
  day: DayComputed,
  rules: TimeRules,
  intervals: readonly TimeInterval[]
): RuleNote[] {
  if (day.frameCutMin === 0) return []
  let before = 0
  let after = 0
  for (const iv of intervals) {
    if (iv.end === null || iv.end <= iv.start || !isCreditedKind(iv.kind)) continue
    if (rules.frameStart !== null && iv.start < rules.frameStart) {
      before += Math.min(iv.end, rules.frameStart) - iv.start
    }
    if (rules.frameEnd !== null && iv.end > rules.frameEnd) {
      after += iv.end - Math.max(iv.start, rules.frameEnd)
    }
  }
  const notes: RuleNote[] = []
  if (before > 0 && rules.frameStart !== null) {
    notes.push({
      text: `${minutesText(before)} before ${formatClock(rules.frameStart)} not credited`,
      tone: 'info'
    })
  }
  if (after > 0 && rules.frameEnd !== null) {
    notes.push({
      text: `${minutesText(after)} after ${formatClock(rules.frameEnd)} not credited`,
      tone: 'info'
    })
  }
  return notes
}

/** All rule notes of a day: frame time first, then the break. */
export function dayRuleNotes(
  day: DayComputed,
  rules: TimeRules,
  intervals: readonly TimeInterval[]
): RuleNote[] {
  const brk = breakNote(day, rules, intervals)
  return [...frameCutNotes(day, rules, intervals), ...(brk ? [brk] : [])]
}
