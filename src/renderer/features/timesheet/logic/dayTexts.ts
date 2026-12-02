/**
 * Plain-language texts about a day for badges and tooltips: what is wrong
 * with a day, how the worked hours came about, and the lines of the day
 * tooltip in the week grid. The language is the first parameter.
 */
import type { DayComputed, DayIssue } from '@shared/rules'
import type { SapDifferenceDay } from '@shared/stats'
import type { DayEntry, Hc, IntervalKind, Language, TimeRules } from '@shared/types'
import { sapReasonWithDelta } from '@renderer/common/SapDifference/sapDiffText'
import { formatFor, holidayDisplayName, translate, type MessageKey } from '@renderer/i18n'
import { absenceLabel, dayKindLabel, INTERVAL_KIND } from './dayKinds'
import { dayRuleNotes } from './ruleNotes'
import { takenFrom } from './dayResult'

const PROBLEM_KEYS: Partial<Record<DayIssue, MessageKey>> = {
  openInterval: 'day.problems.openInterval',
  invalidInterval: 'day.problems.invalidInterval',
  overlap: 'day.problems.overlap'
}

/**
 * Real problems the day header warns about: broken clock intervals only. A
 * day without data is not a problem (it shows a quiet dash), and hours not on
 * a project are a normal remainder.
 */
export function dayProblems(lang: Language, day: DayComputed): string[] {
  return day.issues.flatMap((issue) => {
    const key = PROBLEM_KEYS[issue]
    return key ? [translate(lang, key)] : []
  })
}

/**
 * The day's overtime (Worked - Target, see DayComputed.overtimeHc), or null
 * when there is nothing to show: no time data, or a holiday / full-day
 * absence (also a flextime day off) that comes out at zero.
 */
export function dayOvertimeHc(day: DayComputed): Hc | null {
  if (day.overtimeHc !== 0) return day.overtimeHc
  return day.workOnlyHc > 0 ? 0 : null
}

/** Interval kinds the day tooltip names after their times ("08:00-12:00 Business trip"). */
const NAMED_KINDS: ReadonlySet<IntervalKind> = new Set([
  'vacation',
  'sick',
  'businessTrip',
  'passiveTravel',
  'training'
])

/**
 * Lines of the tooltip on a day header: clock times, what the rules did
 * (frame time, break), SAP's value and why SAP credited differently (when
 * given), absence, target and the overtime of the day.
 */
export function dayDetailLines(
  lang: Language,
  day: DayComputed,
  entry: DayEntry | undefined,
  rules: TimeRules,
  sapDiff?: SapDifferenceDay | null
): string[] {
  const f = formatFor(lang)
  const t = (key: MessageKey, params?: Record<string, string | number>) =>
    translate(lang, key, params)
  const hours = (hc: Hc) => f.hours(hc, { trimZeros: true })
  const lines: string[] = []
  const intervals = entry?.intervals ?? []
  if (intervals.length > 0) {
    // Part of a day as vacation / sick leave, a business trip (passive travel
    // time too) or training is named after its times.
    const times = intervals
      .map((iv) => {
        const span = `${f.clock(iv.start)}-${iv.end === null ? '...' : f.clock(iv.end)}`
        return NAMED_KINDS.has(iv.kind)
          ? `${span} ${dayKindLabel(lang, INTERVAL_KIND[iv.kind])}`
          : span
      })
      .join(', ')
    lines.push(day.homeOffice ? t('day.texts.homeOffice', { times }) : times)
  }
  for (const note of dayRuleNotes(lang, day, rules, intervals)) lines.push(note.text)
  const explained = workedExplanation(lang, day)
  if (explained) lines.push(explained)
  if (sapDiff) lines.push(sapReasonWithDelta(lang, sapDiff.reason, sapDiff.diffHc))
  if (day.holiday) lines.push(holidayDisplayName(day.holiday, lang))
  if (day.absenceType) lines.push(absenceLabel(lang, day.absenceType))
  if (day.doctorHc > 0) lines.push(t('day.texts.doctor', { hours: hours(day.doctorHc) }))
  lines.push(
    t('day.texts.workedTarget', {
      worked: hours(day.workOnlyHc),
      target: hours(day.effectiveTargetHc)
    })
  )
  const overtime = dayOvertimeHc(day)
  if (overtime !== null) {
    lines.push(t('day.texts.overtime', { hours: f.signedHours(overtime, { trimZeros: true }) }))
  }
  for (const p of dayProblems(lang, day)) lines.push(p)
  return lines
}

/**
 * How an overtime figure (week, month) comes about, for its tooltip:
 * "Worked 39.2 h, target 40 h" or, with absences (already deducted from the
 * target), "Worked 31.2 h, target 32 h (absences 8 h deducted)".
 */
export function overtimeTip(lang: Language, workedHc: Hc, absenceHc: Hc, targetHc: Hc): string {
  const f = formatFor(lang)
  const hours = (hc: Hc) => f.hours(hc, { trimZeros: true })
  const params = { worked: hours(workedHc), target: hours(targetHc), absences: hours(absenceHc) }
  return absenceHc > 0
    ? translate(lang, 'timesheet.figures.overtimeTipAbsences', params)
    : translate(lang, 'timesheet.figures.overtimeTip', params)
}

/**
 * Why the worked hours differ from the plain clocked time, or null when they
 * do not: "Clocked 9 h 18 min, break deducted 30 min, credited 8.80 h".
 */
export function workedExplanation(lang: Language, day: DayComputed): string | null {
  const f = formatFor(lang)
  const t = (key: MessageKey, params: Record<string, string>) => translate(lang, key, params)
  const parts: string[] = []
  const changedByRules = day.frameCutMin > 0 || day.breakDeductMin > 0
  if (changedByRules) {
    parts.push(t('day.texts.clocked', { duration: f.minutes(day.grossMin + day.frameCutMin) }))
    if (day.frameCutMin > 0)
      parts.push(t('day.texts.outsideFrame', { duration: f.minutes(day.frameCutMin) }))
    if (day.breakDeductMin > 0)
      parts.push(t('day.texts.breakDeducted', { duration: f.minutes(day.breakDeductMin) }))
    parts.push(t('day.texts.credited', { hours: f.hours(day.ruleWorkedHc) }))
  }
  if (day.manualCreditMin > 0)
    parts.push(t('manualCredit.explain', { minutes: f.minutes(day.manualCreditMin) }))
  if (day.isOverridden) {
    parts.push(
      t(`day.texts.taken.${takenFrom(day)}`, {
        hours: f.hours(day.workedHc),
        rules: f.hours(day.ruleWorkedHc)
      })
    )
  }
  if (parts.length === 0) return null
  const text = parts.join(', ')
  return text.charAt(0).toUpperCase() + text.slice(1)
}
