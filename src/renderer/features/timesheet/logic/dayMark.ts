/**
 * The one small quiet mark in a day's header: what the time rules did that is
 * worth a glance - break deducted, uncredited time outside the frame time,
 * core time not covered (information only). One mark per day, whatever
 * applies; its tooltip has one line per item. A cup when only the break
 * applies, a clock otherwise. A day with time credited by hand shows the
 * pencil instead (its value is the owner's), first line "Credited by you:
 * + 30 min", last that a SAP time statement replaces it. The language is the first parameter.
 */
import type { DayComputed } from '@shared/rules'
import type { Language, TimeInterval, TimeRules } from '@shared/types'
import { minutesToHc } from '@shared/util'
import { formatFor, translate } from '@renderer/i18n'
import { breakNote, coreTimeNote } from './ruleNotes'

export interface DayMark {
  icon: 'break' | 'clock' | 'manual'
  lines: string[]
}

export function dayMark(
  lang: Language,
  day: DayComputed,
  rules: TimeRules,
  intervals: readonly TimeInterval[]
): DayMark | null {
  const f = formatFor(lang)
  const lines: string[] = []
  const manual = day.manualCreditMin > 0
  if (manual)
    lines.push(
      translate(lang, 'manualCredit.markLine', { minutes: f.minutes(day.manualCreditMin) })
    )
  if (day.uncreditedMin > 0) {
    const hours = f.hours(minutesToHc(day.uncreditedMin))
    lines.push(translate(lang, 'day.rules.uncreditedMark', { hours }))
  }
  const brk = day.breakDeductMin > 0 ? breakNote(lang, day, rules, intervals) : null
  if (brk) lines.push(brk.text)
  const core = coreTimeNote(lang, day)
  if (core) lines.push(core.text)
  if (lines.length === 0) return null
  if (manual) return { icon: 'manual', lines: [...lines, translate(lang, 'manualCredit.sapHint')] }
  return { icon: brk && lines.length === 1 ? 'break' : 'clock', lines }
}
