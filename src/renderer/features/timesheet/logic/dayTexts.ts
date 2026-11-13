/**
 * Plain-language texts about a day for badges and tooltips: absence names,
 * what is wrong with a day, and how the worked hours came about.
 */
import type { DayComputed, DayIssue } from '@shared/rules'
import type { AbsenceType } from '@shared/types'
import { formatDuration, formatHc } from '@shared/util'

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
  overlap: 'Time intervals overlap',
  noData: 'No times recorded for this working day'
}

/** Problems the day header warns about (not the allocation state, that has its own row). */
export function dayProblems(day: DayComputed): string[] {
  // An open or broken interval also leaves the day without valid times; say it once.
  const hasIntervalProblem = day.issues.some((i) => i === 'openInterval' || i === 'invalidInterval')
  return day.issues.flatMap((issue) => {
    if (issue === 'noData' && hasIntervalProblem) return []
    const text = PROBLEM_TEXTS[issue]
    return text ? [text] : []
  })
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
