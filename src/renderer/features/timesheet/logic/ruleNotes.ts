/**
 * Plain-language sentences about what the time rules did to a day: the break
 * ("No break clocked - 30 min deducted automatically") and the frame time
 * ("13 min after 19:00 not credited"). Shown in the day panel, the day
 * tooltip and the small break icon of the day header. The language is the
 * first parameter. See docs/features/time-rules.md (rules 3-5).
 */
import { isCreditedKind, type DayComputed } from '@shared/rules'
import type { Language, TimeInterval, TimeRules } from '@shared/types'
import { formatFor, translate, type MessageKey, type MessageParams } from '@renderer/i18n'

/** 'info' when the rule cost credited time (worth noticing), 'quiet' otherwise. */
export type RuleNoteTone = 'info' | 'quiet'

export interface RuleNote {
  text: string
  tone: RuleNoteTone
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
  lang: Language,
  day: DayComputed,
  rules: TimeRules,
  intervals: readonly TimeInterval[]
): RuleNote | null {
  if (day.grossMin === 0) return null
  const f = formatFor(lang)
  const t = (key: MessageKey, params: MessageParams) => translate(lang, key, params)
  const minBreak = rules.minBreakByWeekday[day.weekday] ?? 0
  const taken = day.breakTakenMin
  const deducted = day.breakDeductMin
  if (minBreak === 0) {
    return {
      text: t('day.rules.noBreakRule', { weekday: f.weekdayLong(day.weekday) }),
      tone: 'quiet'
    }
  }
  if (deducted > 0) {
    // Only part of the minimum was deducted: the rule applies to the time over the limit.
    const partial = deducted < minBreak - taken
    const withLimit = (text: string): string =>
      partial ? t('day.rules.onlyOver', { text, after: f.minutes(rules.breakAppliesAfter) }) : text
    if (taken > 0) {
      const text = t('day.rules.tooShort', {
        taken: f.minutes(taken),
        deducted: f.minutes(deducted),
        minimum: f.minutes(minBreak)
      })
      return { text: withLimit(text), tone: 'info' }
    }
    // Gaps outside the break window do not count: say where the break must be.
    const text =
      validIntervals(intervals).length > 1
        ? t('day.rules.noBreakBetween', {
            from: f.clock(rules.breakWindowStart),
            to: f.clock(rules.breakWindowEnd),
            deducted: f.minutes(deducted)
          })
        : t('day.rules.noBreakClocked', { deducted: f.minutes(deducted) })
    return { text: withLimit(text), tone: 'info' }
  }
  if (taken >= minBreak) {
    return { text: t('day.rules.breakTaken', { taken: f.minutes(taken) }), tone: 'quiet' }
  }
  return {
    text: t('day.rules.underLimit', { after: f.minutes(rules.breakAppliesAfter) }),
    tone: 'quiet'
  }
}

/**
 * Credited work outside the frame time, split into before the frame start
 * and after the frame end: "13 min after 19:00 not credited". Empty when
 * nothing was cut.
 */
export function frameCutNotes(
  lang: Language,
  day: DayComputed,
  rules: TimeRules,
  intervals: readonly TimeInterval[]
): RuleNote[] {
  if (day.frameCutMin === 0) return []
  const f = formatFor(lang)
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
    const params = { minutes: f.minutes(before), time: f.clock(rules.frameStart) }
    notes.push({ text: translate(lang, 'day.rules.before', params), tone: 'info' })
  }
  if (after > 0 && rules.frameEnd !== null) {
    const params = { minutes: f.minutes(after), time: f.clock(rules.frameEnd) }
    notes.push({ text: translate(lang, 'day.rules.after', params), tone: 'info' })
  }
  return notes
}

/** All rule notes of a day: frame time first, then the break. */
export function dayRuleNotes(
  lang: Language,
  day: DayComputed,
  rules: TimeRules,
  intervals: readonly TimeInterval[]
): RuleNote[] {
  const brk = breakNote(lang, day, rules, intervals)
  return [...frameCutNotes(lang, day, rules, intervals), ...(brk ? [brk] : [])]
}
