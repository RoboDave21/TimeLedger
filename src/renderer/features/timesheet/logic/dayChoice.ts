/**
 * The day panel's question "What was this day?" - Worked, Vacation, Sick,
 * Flextime off, or behind "More" a whole day of training or short-time work -
 * and the rules around it: which answer a stored day has,
 * when hours are missing on the target (and which buttons may fill them),
 * and what a whole-day absence would remove (for the question before
 * switching). Pure; texts take the language as their first parameter.
 */
import type { DayComputed } from '@shared/rules'
import type { AbsenceType, DayEntry, Hc, IsoDate, Language } from '@shared/types'
import { formatFor, translate } from '@renderer/i18n'
import { absenceLabel } from './dayKinds'

/** The answer of the day panel: worked (maybe with a part-day absence) or a whole-day absence. */
export type DayChoice = 'worked' | AbsenceType

/** A whole-day absence (no `hc`) answers with its kind; everything else is "worked". */
export function dayChoiceOf(entry: DayEntry | undefined): DayChoice {
  const absence = entry?.absence
  return absence && absence.hc === undefined ? absence.type : 'worked'
}

/**
 * Hours missing on the day's target, or 0 when the panel shows no note.
 * The note appears only when all of this holds: the day is not a whole-day
 * absence, it has clock times and every interval has an end and does not end
 * before it starts (a running or broken day is not judged), it is today or
 * in the past, and Worked + absences (incl. doctor's visits and flextime
 * intervals) stay below the target. Equal to the negative overtime.
 */
export function missingHoursHc(day: DayComputed, entry: DayEntry | undefined, today: IsoDate): Hc {
  if (!entry || dayChoiceOf(entry) !== 'worked') return 0
  if (entry.intervals.length === 0 || day.date > today) return 0
  if (entry.intervals.some((iv) => iv.end === null || iv.end < iv.start)) return 0
  return Math.max(0, day.targetHc - day.workOnlyHc - day.absenceHc)
}

/**
 * Buttons of the missing-hours note. One day holds one absence: without one,
 * both are offered; with a part-day vacation or sick leave only that kind
 * (the missing hours are added to it); with an old part-day flextime or
 * other absence none (missing hours go to flextime anyway).
 */
export function missingHoursChoices(entry: DayEntry | undefined): ('vacation' | 'sick')[] {
  const current = entry?.absence?.type
  if (!current) return ['vacation', 'sick']
  return current === 'vacation' || current === 'sick' ? [current] : []
}

/** What a whole-day absence would remove from a day: clock times, project hours, taken-over hours. */
export interface WorkEntries {
  /** "07:12-16:15, 17:00-..." or null without clock times. */
  times: string | null
  /** Hours on projects that day (0 = none). */
  projectHc: Hc
  /** Worked hours taken over (old workbook, time statement), null when none. */
  takenHc: Hc | null
}

/** What a whole-day `type` would remove (a whole day of training keeps the project hours). */
export function workEntriesOf(
  lang: Language,
  entry: DayEntry | undefined,
  type?: AbsenceType
): WorkEntries {
  const f = formatFor(lang)
  const intervals = entry?.intervals ?? []
  const times =
    intervals.length === 0
      ? null
      : intervals
          .map((iv) => `${f.clock(iv.start)}-${iv.end === null ? '...' : f.clock(iv.end)}`)
          .join(', ')
  const projectHc =
    type === 'training' ? 0 : (entry?.allocations ?? []).reduce((sum, a) => sum + a.hc, 0)
  return { times, projectHc, takenHc: entry?.workedOverrideHc ?? null }
}

/** "Times (07:12-16:15) and 4.00 h on projects are entered on this day." */
export function workEntriesSentence(lang: Language, work: WorkEntries): string {
  const hours = formatFor(lang).hours(work.projectHc)
  if (work.times && work.projectHc > 0)
    return translate(lang, 'day.absence.conflictBoth', { times: work.times, hours })
  if (work.times) return translate(lang, 'day.absence.conflictTimes', { times: work.times })
  if (work.projectHc === 0 && work.takenHc !== null)
    return translate(lang, 'day.absence.conflictTaken', {
      hours: formatFor(lang).hours(work.takenHc)
    })
  return translate(lang, 'day.absence.conflictProjects', { hours })
}

/**
 * The notice before a day with times becomes a whole-day absence, one
 * sentence: "Whole day Vacation: the times 07:12-16:15 and 4.00 h on
 * projects will be deleted."
 */
export function switchSentence(lang: Language, type: AbsenceType, work: WorkEntries): string {
  const params = {
    type: absenceLabel(lang, type),
    times: work.times ?? '',
    hours: formatFor(lang).hours(work.projectHc)
  }
  if (work.times && work.projectHc > 0) return translate(lang, 'day.absence.switchBoth', params)
  if (work.times) return translate(lang, 'day.absence.switchTimes', params)
  if (work.projectHc === 0 && work.takenHc !== null)
    return translate(lang, 'day.absence.switchTaken', {
      ...params,
      hours: formatFor(lang).hours(work.takenHc)
    })
  return translate(lang, 'day.absence.switchProjects', params)
}

/** "A whole day of vacation has no working time." */
export function noWorkSentence(lang: Language, type: AbsenceType): string {
  if (type === 'vacation') return translate(lang, 'day.absence.noWorkVacation')
  if (type === 'sick') return translate(lang, 'day.absence.noWorkSick')
  if (type === 'flextime') return translate(lang, 'day.absence.noWorkFlextime')
  if (type === 'shortTime') return translate(lang, 'day.absence.noWorkShortTime')
  if (type === 'training') return translate(lang, 'day.absence.noWorkTraining')
  return translate(lang, 'day.absence.noWorkOther', { type: absenceLabel(lang, type) })
}
