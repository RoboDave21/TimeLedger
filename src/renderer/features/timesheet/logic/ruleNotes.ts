/**
 * Plain-language sentences about what the time rules did to a day: the break
 * ("No break clocked - 30 min deducted automatically"), the frame time
 * ("Uncredited time: 13 min after 19:00") and, as information only, core time
 * not covered ("Core time not covered: 13:30-13:52"). Shown in the day panel,
 * the day tooltip and the small mark of the day header. The language is the
 * first parameter. See docs/features/time-rules.md (rules 3-5, core time).
 */
import { REASON_TOLERANCE_HC, type DayComputed } from '@shared/rules'
import type { Language, TimeInterval, TimeRules } from '@shared/types'
import { formatClockRanges } from '@shared/util'
import { formatFor, translate, type MessageKey, type MessageParams } from '@renderer/i18n'
import { takenFrom } from './dayResult'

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

/** A value from the SAP time statement that differs from the rules (it carries the SAP mark). */
function sapDiffers(day: DayComputed): boolean {
  return (
    day.overrideSource === 'sapStatement' &&
    Math.abs(day.workedHc - day.ruleWorkedHc) > REASON_TOLERANCE_HC
  )
}

/**
 * Uncredited time: credited work outside the frame time, split into before
 * the frame start and after the frame end ("Uncredited time: 13 min after
 * 19:00"). Uses the pieces of the day rules - the same ones the period list
 * of uncredited time shows. A day with worked hours from the time system also
 * says that it counts as settled. Empty when nothing was cut. A day that keeps
 * SAP's value where it differs from the rules says only "settled": what the
 * rules cut would contradict the reason under SAP's value ("SAP did not cut
 * after 19:00").
 */
export function frameCutNotes(lang: Language, day: DayComputed, rules: TimeRules): RuleNote[] {
  if (day.frameCutMin === 0) return []
  const settled = {
    text: translate(lang, `day.rules.settled.${takenFrom(day)}`),
    tone: 'quiet' as const
  }
  if (sapDiffers(day)) return [settled]
  const f = formatFor(lang)
  let before = 0
  let after = 0
  for (const p of day.frameCutPieces) {
    if (rules.frameStart !== null && p.start < rules.frameStart) before += p.end - p.start
    else after += p.end - p.start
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
  if (day.isOverridden) notes.push(settled)
  return notes
}

/** "Core time not covered: 13:30-13:52" (information only), or null. */
export function coreTimeNote(lang: Language, day: DayComputed): RuleNote | null {
  if (day.coreGaps.length === 0) return null
  const pieces = formatClockRanges(day.coreGaps)
  return { text: translate(lang, 'day.rules.coreGap', { pieces }), tone: 'quiet' }
}

/** All rule notes of a day: uncredited time first, then the break, then the core time. */
export function dayRuleNotes(
  lang: Language,
  day: DayComputed,
  rules: TimeRules,
  intervals: readonly TimeInterval[]
): RuleNote[] {
  const brk = breakNote(lang, day, rules, intervals)
  const core = coreTimeNote(lang, day)
  return [...frameCutNotes(lang, day, rules), ...(brk ? [brk] : []), ...(core ? [core] : [])]
}
