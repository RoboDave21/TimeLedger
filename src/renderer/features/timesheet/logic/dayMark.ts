/**
 * The one small quiet mark in a day's header: what the time rules did that is
 * worth a glance - break deducted, uncredited time outside the frame time,
 * core time not covered (information only). One mark per day, whatever
 * applies; its tooltip has one line per item. A cup when only the break
 * applies, a clock otherwise. The language is the first parameter.
 */
import type { DayComputed } from '@shared/rules'
import type { Language, TimeInterval, TimeRules } from '@shared/types'
import { minutesToHc } from '@shared/util'
import { formatFor, translate } from '@renderer/i18n'
import { breakNote, coreTimeNote } from './ruleNotes'

export interface DayMark {
  icon: 'break' | 'clock'
  lines: string[]
}

export function dayMark(
  lang: Language,
  day: DayComputed,
  rules: TimeRules,
  intervals: readonly TimeInterval[]
): DayMark | null {
  const lines: string[] = []
  if (day.uncreditedMin > 0) {
    const hours = formatFor(lang).hours(minutesToHc(day.uncreditedMin))
    lines.push(translate(lang, 'day.rules.uncreditedMark', { hours }))
  }
  const brk = day.breakDeductMin > 0 ? breakNote(lang, day, rules, intervals) : null
  if (brk) lines.push(brk.text)
  const core = coreTimeNote(lang, day)
  if (core) lines.push(core.text)
  if (lines.length === 0) return null
  return { icon: brk && lines.length === 1 ? 'break' : 'clock', lines }
}
