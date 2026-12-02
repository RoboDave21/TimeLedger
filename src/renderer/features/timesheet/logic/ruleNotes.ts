/**
 * Plain-language sentences about what the time rules did to a day: the break
 * ("No break clocked - 30 min deducted automatically"), the frame time
 * ("Uncredited time: 13 min after 19:00") and, as information only, core time
 * not covered ("Core time not covered: 13:30-13:52"). Shown in the day panel,
 * the day tooltip and the small mark of the day header. The language is the
 * first parameter. See docs/features/time-rules.md (rules 3-5, core time).
 * A note about time a rule took carries `credit` (that rule, what it took,
 * what is credited by hand) for "Credit anyway"; once credited, its text says
 * so ("30 min before 06:45 - credited by you", tone 'credited').
 */
import { REASON_TOLERANCE_HC, type DayComputed } from '@shared/rules'
import type { Language, ManualCreditRule, Minutes, TimeInterval, TimeRules } from '@shared/types'
import { formatClockRanges } from '@shared/util'
import { formatFor, translate, type MessageKey, type MessageParams } from '@renderer/i18n'
import { takenFrom } from './dayResult'

/**
 * 'info' when the rule cost credited time (worth noticing), 'credited' when
 * that time is credited by hand (pencil mark), 'quiet' otherwise.
 */
export type RuleNoteTone = 'info' | 'quiet' | 'credited'

/** What a note's rule took and what of it is credited by hand. */
export interface NoteCredit {
  rule: ManualCreditRule
  takenMin: Minutes
  creditedMin: Minutes
}

export interface RuleNote {
  text: string
  tone: RuleNoteTone
  /** Only on a note about time a rule took, on a day without a taken-over value. */
  credit?: NoteCredit
}

/** The credit of one rule, or undefined on a day with a taken-over value. */
function creditOf(day: DayComputed, rule: ManualCreditRule): NoteCredit | undefined {
  if (day.isOverridden) return undefined
  return { rule, takenMin: day.ruleTakenMin[rule], creditedMin: day.manualCreditByRule[rule] }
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
    const credit = creditOf(day, 'break')
    if (credit && credit.creditedMin > 0) {
      const full = credit.creditedMin >= deducted
      const text = t(full ? 'manualCredit.note.breakAll' : 'manualCredit.note.breakPart', {
        credited: f.minutes(credit.creditedMin),
        deducted: f.minutes(deducted)
      })
      return { text, tone: 'credited', credit }
    }
    const withCredit = (note: RuleNote): RuleNote => (credit ? { ...note, credit } : note)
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
      return withCredit({ text: withLimit(text), tone: 'info' })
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
    return withCredit({ text: withLimit(text), tone: 'info' })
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
 * after 19:00"). Minutes credited by hand change the note to "30 min before
 * 06:45 - credited by you" (or "20 of 30 min ...").
 */
export function frameCutNotes(lang: Language, day: DayComputed, rules: TimeRules): RuleNote[] {
  if (day.frameCutMin === 0) return []
  const settled = {
    text: translate(lang, `day.rules.settled.${takenFrom(day)}`),
    tone: 'quiet' as const
  }
  if (sapDiffers(day)) return [settled]
  const f = formatFor(lang)
  const notes: RuleNote[] = []
  const edges = [
    ['frameStart', rules.frameStart, 'before'],
    ['frameEnd', rules.frameEnd, 'after']
  ] as const
  for (const [rule, time, word] of edges) {
    const taken = day.ruleTakenMin[rule]
    if (taken === 0 || time === null) continue
    const params = { minutes: f.minutes(taken), time: f.clock(time) }
    const credit = creditOf(day, rule)
    if (credit && credit.creditedMin > 0) {
      const part = credit.creditedMin < taken
      const key = `manualCredit.note.${word}${part ? 'Part' : 'All'}` as const
      const text = translate(lang, key, { ...params, credited: f.minutes(credit.creditedMin) })
      notes.push({ text, tone: 'credited', credit })
    } else {
      const text = translate(lang, `day.rules.${word}`, params)
      notes.push({ text, tone: 'info', ...(credit ? { credit } : {}) })
    }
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
