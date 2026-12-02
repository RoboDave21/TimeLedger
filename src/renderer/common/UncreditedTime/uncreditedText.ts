/**
 * Texts of the uncredited-time list: the frame time as words ("06:45-19:00",
 * "until 19:00"), a day's clocked times and cut pieces, the total in both
 * notations ("1 h 25 min (1.42 h)"; a day is "13 min"), and the whole list as
 * plain text for an e-mail to HR (one line per day plus the total), in the
 * UI language. The language is the first parameter.
 */
import { weekdayIndex } from '@shared/calendar'
import type { UncreditedDay, UncreditedSummary } from '@shared/stats'
import type { IsoDate, Language, TimeRules } from '@shared/types'
import { formatClockRanges } from '@shared/util'
import { formatFor, translate } from '@renderer/i18n'

/** "06:45-19:00"; "from 06:45" / "until 19:00" when one side has no limit. */
export function frameText(
  lang: Language,
  rules: Pick<TimeRules, 'frameStart' | 'frameEnd'>
): string {
  const f = formatFor(lang)
  const { frameStart, frameEnd } = rules
  if (frameStart !== null && frameEnd !== null) return `${f.clock(frameStart)}-${f.clock(frameEnd)}`
  if (frameStart !== null)
    return translate(lang, 'uncredited.frameStartOnly', { time: f.clock(frameStart) })
  if (frameEnd !== null)
    return translate(lang, 'uncredited.frameEndOnly', { time: f.clock(frameEnd) })
  return ''
}

/** "Mon, 3 Nov 2026" / "Mo, 3. Nov 2026" */
export function dayText(lang: Language, date: IsoDate): string {
  const f = formatFor(lang)
  return `${f.weekdayShort(weekdayIndex(date))}, ${f.dayMonthYear(date)}`
}

function dayLine(lang: Language, d: UncreditedDay): string {
  const f = formatFor(lang)
  return translate(lang, 'uncredited.text.line', {
    day: dayText(lang, d.date),
    clocked: formatClockRanges(d.clocked),
    pieces: formatClockRanges(d.pieces),
    minutes: f.minutes(d.minutes)
  })
}

/**
 * The total in both notations: "1 h 25 min (1.42 h)". The hours are the sum
 * of the days' rounded hours (as the time system adds them up), so they can
 * differ by a hundredth from the minutes converted at once - hence no "=".
 */
export function totalText(lang: Language, summary: UncreditedSummary): string {
  const f = formatFor(lang)
  return translate(lang, 'uncredited.totalBoth', {
    minutes: f.minutes(summary.totalMin),
    hours: f.hours(summary.totalHc)
  })
}

/**
 * The list as plain text: a title line, one line per day, the total. Days
 * whose cut time is all credited by hand are left out (nothing to raise).
 */
export function uncreditedPlainText(
  lang: Language,
  summary: UncreditedSummary,
  rules: Pick<TimeRules, 'frameStart' | 'frameEnd'>,
  periodLabel: string
): string {
  const lines = [
    translate(lang, 'uncredited.text.title', {
      period: periodLabel,
      frame: frameText(lang, rules)
    }),
    ...summary.days.filter((d) => d.minutes > 0).map((d) => dayLine(lang, d)),
    translate(lang, 'uncredited.text.total', { total: totalText(lang, summary) })
  ]
  return lines.join('\n')
}
