/**
 * "Several days" of a whole-day absence in the day panel: the open day is the
 * first day, the user picks the last one ("until"). The range may not end before the open
 * day and may span at most MAX_ABSENCE_RANGE_DAYS calendar days (enough for a
 * long vacation, small enough that a typo in the year does not fill months).
 */
import { addDays, weekdayIndex } from '@shared/calendar'
import type { IsoDate, Language } from '@shared/types'
import { formatFor } from '@renderer/i18n'

/** Longest range in calendar days, the open day included (six weeks). */
export const MAX_ABSENCE_RANGE_DAYS = 42

/** Why an "until" date is not accepted. */
export type AbsenceRangeProblem = 'before' | 'tooLong'

/** Last day the range may reach from `from`. */
export function latestUntil(from: IsoDate): IsoDate {
  return addDays(from, MAX_ABSENCE_RANGE_DAYS - 1)
}

/** null when `from` .. `until` is a range the panel may apply. */
export function absenceRangeProblem(from: IsoDate, until: IsoDate): AbsenceRangeProblem | null {
  if (until < from) return 'before'
  if (until > latestUntil(from)) return 'tooLong'
  return null
}

/** "Mon 9 Nov" / "Mo 9. Nov"; with `comma` "Mon, 9 Nov" / "Mo, 9. Nov". */
export function rangeDayText(lang: Language, date: IsoDate, comma = false): string {
  const f = formatFor(lang)
  return `${f.weekdayShort(weekdayIndex(date))}${comma ? ',' : ''} ${f.dayAndMonth(date)}`
}

/** "Tue 10 Nov, Wed 11 Nov" - the days a range skipped. */
export function rangeDayList(lang: Language, dates: readonly IsoDate[]): string {
  return dates.map((d) => rangeDayText(lang, d)).join(', ')
}
