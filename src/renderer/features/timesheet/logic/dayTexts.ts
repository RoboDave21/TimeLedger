/**
 * Plain-language texts about a day for badges and tooltips: absence names,
 * what is wrong with a day, how the worked hours came about, and the lines of
 * the day tooltip in the week grid.
 */
import type { DayComputed, DayIssue } from '@shared/rules'
import type { AbsenceType, DayEntry } from '@shared/types'
import { formatClock, formatDuration, formatHc } from '@shared/util'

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
 * Lines of the tooltip on a day header: clock times, rule effects, absence,
 * target and the effect on flextime.
 */
export function dayDetailLines(day: DayComputed, entry: DayEntry | undefined): string[] {
  const lines: string[] = []
  const intervals = entry?.intervals ?? []
  if (intervals.length > 0) {
    const times = intervals.map(
      (iv) => `${formatClock(iv.start)}-${iv.end === null ? '...' : formatClock(iv.end)}`
    )
    lines.push(times.join(', ') + (day.homeOffice ? ' (home office)' : ''))
  }
  const explained = workedExplanation(day)
  if (explained) lines.push(explained)
  if (day.holiday) lines.push(day.holiday.name)
  if (day.absenceType) lines.push(ABSENCE_LABELS[day.absenceType])
  lines.push(`Worked ${hours(day.workedHc)} h, target ${hours(day.targetHc)} h`)
  if (day.flexDeltaHc !== 0) {
    lines.push(`Flextime ${formatHc(day.flexDeltaHc, { trimZeros: true, showPlus: true })} h`)
  }
  for (const p of dayProblems(day)) lines.push(p)
  return lines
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
