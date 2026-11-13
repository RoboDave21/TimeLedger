/**
 * Plain-language texts about a day for badges and tooltips: absence names,
 * what is wrong with a day, how the worked hours came about, and the lines of
 * the day tooltip in the week grid.
 */
import type { DayComputed, DayIssue } from '@shared/rules'
import type { AbsenceType, DayEntry, Hc, TimeRules } from '@shared/types'
import { formatClock, formatDuration, formatHc } from '@shared/util'
import { dayRuleNotes } from './ruleNotes'

export const ABSENCE_LABELS: Record<AbsenceType, string> = {
  vacation: 'Vacation',
  sick: 'Sick',
  flextime: 'Flextime day',
  otherPaid: 'Paid leave'
}

/** Badge tone of an absence (colour meanings: info = vacation, flextime = violet). */
export const ABSENCE_TONES: Record<AbsenceType, 'info' | 'flextime' | 'neutral'> = {
  vacation: 'info',
  sick: 'neutral',
  flextime: 'flextime',
  otherPaid: 'neutral'
}

const PROBLEM_TEXTS: Partial<Record<DayIssue, string>> = {
  openInterval: 'A time interval has no end time',
  invalidInterval: 'A time interval ends before it starts',
  overlap: 'Time intervals overlap'
}

/**
 * Real problems the day header warns about: broken clock intervals only. A
 * day without data is not a problem (it shows a quiet dash), and hours not on
 * a project are a normal remainder.
 */
export function dayProblems(day: DayComputed): string[] {
  return day.issues.flatMap((issue) => {
    const text = PROBLEM_TEXTS[issue]
    return text ? [text] : []
  })
}

const hours = (hc: number) => formatHc(hc, { trimZeros: true })

/**
 * The day's overtime (Worked - Target, see DayComputed.overtimeHc), or null
 * when there is nothing to show: no time data, or a holiday / full-day
 * absence (also a flextime day off) that comes out at zero.
 */
export function dayOvertimeHc(day: DayComputed): Hc | null {
  if (day.overtimeHc !== 0) return day.overtimeHc
  return day.workOnlyHc > 0 ? 0 : null
}

/**
 * Lines of the tooltip on a day header: clock times, what the rules did
 * (frame time, break), absence, target and the overtime of the day.
 */
export function dayDetailLines(
  day: DayComputed,
  entry: DayEntry | undefined,
  rules: TimeRules
): string[] {
  const lines: string[] = []
  const intervals = entry?.intervals ?? []
  if (intervals.length > 0) {
    const times = intervals.map(
      (iv) => `${formatClock(iv.start)}-${iv.end === null ? '...' : formatClock(iv.end)}`
    )
    lines.push(times.join(', ') + (day.homeOffice ? ' (home office)' : ''))
  }
  for (const note of dayRuleNotes(day, rules, intervals)) lines.push(note.text)
  const explained = workedExplanation(day)
  if (explained) lines.push(explained)
  if (day.holiday) lines.push(day.holiday.name)
  if (day.absenceType) lines.push(ABSENCE_LABELS[day.absenceType])
  if (day.doctorHc > 0) lines.push(`Doctor's visit ${hours(day.doctorHc)} h`)
  lines.push(`Worked ${hours(day.workOnlyHc)} h, target ${hours(day.effectiveTargetHc)} h`)
  const overtime = dayOvertimeHc(day)
  if (overtime !== null) {
    lines.push(`Overtime ${formatHc(overtime, { trimZeros: true, showPlus: true })} h`)
  }
  for (const p of dayProblems(day)) lines.push(p)
  return lines
}

/**
 * How an overtime figure (week, month) comes about, for its tooltip:
 * "Worked 39.2 h, target 40 h" or, with absences (already deducted from the
 * target), "Worked 31.2 h, target 32 h (absences 8 h deducted)".
 */
export function overtimeTip(workedHc: Hc, absenceHc: Hc, targetHc: Hc): string {
  const absences = absenceHc > 0 ? ` (absences ${hours(absenceHc)} h deducted)` : ''
  return `Worked ${hours(workedHc)} h, target ${hours(targetHc)} h${absences}`
}

/**
 * Why the worked hours differ from the plain clocked time, or null when they
 * do not: "Clocked 9:18, break deducted 0:30, credited 8.80 h".
 */
export function workedExplanation(day: DayComputed): string | null {
  const parts: string[] = []
  const changedByRules = day.frameCutMin > 0 || day.breakDeductMin > 0
  if (changedByRules) {
    parts.push(`Clocked ${formatDuration(day.grossMin + day.frameCutMin)}`)
    if (day.frameCutMin > 0) parts.push(`outside frame time ${formatDuration(day.frameCutMin)}`)
    if (day.breakDeductMin > 0) parts.push(`break deducted ${formatDuration(day.breakDeductMin)}`)
    parts.push(`credited ${formatHc(day.ruleWorkedHc)} h`)
  }
  if (day.isOverridden) {
    parts.push(
      `entered manually ${formatHc(day.workedHc)} h (rules: ${formatHc(day.ruleWorkedHc)} h)`
    )
  }
  if (parts.length === 0) return null
  const text = parts.join(', ')
  return text.charAt(0).toUpperCase() + text.slice(1)
}
