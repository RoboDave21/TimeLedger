/**
 * Titles of weeks and months on the timesheet and accessible names of its
 * cells. The language is the first parameter ("Week 46" / "KW 46").
 */
import { addDays, isoWeekOf, minDate, type WeekSegment } from '@shared/calendar'
import type { IsoDate, Language } from '@shared/types'
import { formatFor, translate } from '@renderer/i18n'

/** "Week 46" / "KW 46" */
export function weekTitle(lang: Language, monday: IsoDate): string {
  return formatFor(lang).weekLabel(isoWeekOf(monday).week)
}

/** "5 – 9 Oct", "28 Sep – 2 Oct", "1 Nov" (no year; the month header says it). */
export function rangeLabel(lang: Language, from: IsoDate, to: IsoDate): string {
  return formatFor(lang).dateRange(from, to, { year: false })
}

/** Working-day range of a week: Monday to Friday, through Sunday / Saturday when the weekend has data. */
export function weekRangeLabel(
  lang: Language,
  monday: IsoDate,
  saturdayHasData = false,
  sundayHasData = false
): string {
  const lastOffset = sundayHasData ? 6 : saturdayHasData ? 5 : 4
  return rangeLabel(lang, monday, addDays(monday, lastOffset))
}

/**
 * Range of a week segment: its first date to its last working day (through
 * the weekend only when it has data), never past the month's end.
 */
export function segmentRangeLabel(
  lang: Language,
  segment: WeekSegment,
  saturdayHasData = false,
  sundayHasData = false
): string {
  const lastOffset = sundayHasData ? 6 : saturdayHasData ? 5 : 4
  const end = minDate(segment.range.to, addDays(segment.monday, lastOffset))
  return end < segment.range.from
    ? rangeLabel(lang, segment.range.from, segment.range.to)
    : rangeLabel(lang, segment.range.from, end)
}

/**
 * The days of a week segment by their numbers only, for a narrow column head
 * of the "Whole month" card (the card names the month): "9.–13." / "9–13",
 * "30." for a single day. Working days like segmentRangeLabel (a weekend-only
 * segment: its own days).
 */
export function segmentDaysLabel(lang: Language, segment: WeekSegment): string {
  const end = minDate(segment.range.to, addDays(segment.monday, 4))
  const to = end < segment.range.from ? segment.range.to : end
  const num = (d: IsoDate): string => {
    const day = Number(d.slice(8, 10))
    return lang === 'de' ? `${day}.` : String(day)
  }
  return to === segment.range.from ? num(to) : `${num(segment.range.from)}–${num(to)}`
}

/** "October 2026" / "Oktober 2026" */
export function monthTitle(lang: Language, year: number, month: number): string {
  return formatFor(lang).monthYear(year, month)
}

/**
 * "Weeks 45 – 49": the first and last week actually listed for the month (a
 * weekend-only week without data is hidden, so it is not named either).
 * Empty text for an empty list.
 */
export function monthWeeksLabel(lang: Language, segments: readonly WeekSegment[]): string {
  if (segments.length === 0) return ''
  const first = segments[0].isoWeek
  const last = segments[segments.length - 1].isoWeek
  return translate(lang, 'timesheet.month.weeks', { first, last })
}

/** "Tuesday 10 November" / "Dienstag, 10. November" (for accessible names of cells). */
export function dayName(lang: Language, date: IsoDate): string {
  return formatFor(lang).dayName(date)
}
