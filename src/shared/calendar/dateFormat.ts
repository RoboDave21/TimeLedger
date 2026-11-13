import type { IsoDate, Language } from '../types'
import { parseIsoDate, weekdayIndex } from './dates'
import { UI_MONTHS, UI_MONTHS_SHORT, WEEKDAY_LONG_BY_LANG, WEEKDAY_SHORT_BY_LANG } from './names'

/**
 * Display formatting of dates, weekday and month names. The `lang` parameter
 * defaults to English so older callers keep their output. UI German: "Mo 9.",
 * "9. - 13. Nov", "Montag, 9. November 2026", Austrian month names. The SAP
 * period labels use `monthName` (standard German "Januar") - keep it that way.
 */

/** English weekday names, Monday first (index = WeekdayIndex). */
export const WEEKDAY_SHORT = WEEKDAY_SHORT_BY_LANG.en
export const WEEKDAY_LONG = WEEKDAY_LONG_BY_LANG.en

/** Month names of the SAP booking text (standard German, not Austrian). */
const SAP_MONTHS: Record<Language, readonly string[]> = {
  en: UI_MONTHS.en,
  de: [
    'Januar',
    'Februar',
    'März',
    'April',
    'Mai',
    'Juni',
    'Juli',
    'August',
    'September',
    'Oktober',
    'November',
    'Dezember'
  ]
}

/** Month name for month 1..12 as used in the SAP booking text ("Januar 2026"). */
export function monthName(month: number, lang: Language): string {
  return SAP_MONTHS[lang][month - 1] ?? ''
}

/** Month name of the user interface: "January" / "Jänner". */
export function uiMonthName(month: number, lang: Language = 'en'): string {
  return UI_MONTHS[lang][month - 1] ?? ''
}

/** Short month name of the user interface: "Aug" / "Jän". */
export function monthShort(month: number, lang: Language = 'en'): string {
  return UI_MONTHS_SHORT[lang][month - 1] ?? ''
}

/** "Mon" / "Mo" for a WeekdayIndex. */
export function weekdayShort(weekday: number, lang: Language = 'en'): string {
  return WEEKDAY_SHORT_BY_LANG[lang][weekday] ?? ''
}

/** "Monday" / "Montag" for a WeekdayIndex. */
export function weekdayLong(weekday: number, lang: Language = 'en'): string {
  return WEEKDAY_LONG_BY_LANG[lang][weekday] ?? ''
}

/** Day number as written before a month: "9" / "9." */
function dayNum(day: number, lang: Language): string {
  return lang === 'de' ? `${day}.` : String(day)
}

/** "9 Nov" / "9. Nov" */
export function formatDayMonthShort(date: IsoDate, lang: Language = 'en'): string {
  const { month, day } = parseIsoDate(date)
  return `${dayNum(day, lang)} ${monthShort(month, lang)}`
}

/** "9 Nov 2026" / "9. Nov 2026" (a date in lists where the year matters) */
export function formatDayMonthYear(date: IsoDate, lang: Language = 'en'): string {
  return `${formatDayMonthShort(date, lang)} ${parseIsoDate(date).year}`
}

/** "Mon 9" / "Mo 9." */
export function formatWeekdayDay(date: IsoDate, lang: Language = 'en'): string {
  const { day } = parseIsoDate(date)
  return `${weekdayShort(weekdayIndex(date), lang)} ${dayNum(day, lang)}`
}

/** "Mon 9 Nov" / "Mo 9. Nov" */
export function formatDateShort(date: IsoDate, lang: Language = 'en'): string {
  return `${weekdayShort(weekdayIndex(date), lang)} ${formatDayMonthShort(date, lang)}`
}

/** "Monday, 9 November 2026" / "Montag, 9. November 2026" */
export function formatDateLong(date: IsoDate, lang: Language = 'en'): string {
  const { year, month, day } = parseIsoDate(date)
  const weekday = weekdayLong(weekdayIndex(date), lang)
  return `${weekday}, ${dayNum(day, lang)} ${uiMonthName(month, lang)} ${year}`
}

/** "Tuesday 10 November" / "Dienstag, 10. November" (accessible names of cells). */
export function formatDayName(date: IsoDate, lang: Language = 'en'): string {
  const { month, day } = parseIsoDate(date)
  const weekday = weekdayLong(weekdayIndex(date), lang)
  const sep = lang === 'de' ? ', ' : ' '
  return `${weekday}${sep}${dayNum(day, lang)} ${uiMonthName(month, lang)}`
}

/**
 * A date range without the year: "5 - 9 Oct", "28 Sep - 2 Oct", "1 Nov";
 * German "5. - 9. Okt", "28. Sep - 2. Okt", "1. Nov".
 */
export function formatDateRange(from: IsoDate, to: IsoDate, lang: Language = 'en'): string {
  const a = parseIsoDate(from)
  const b = parseIsoDate(to)
  if (from === to) return formatDayMonthShort(from, lang)
  if (a.month !== b.month)
    return `${formatDayMonthShort(from, lang)} - ${formatDayMonthShort(to, lang)}`
  return `${dayNum(a.day, lang)} - ${formatDayMonthShort(to, lang)}`
}

/** "October 2026" / "Oktober 2026" (UI month names). */
export function formatMonthYear(year: number, month: number, lang: Language = 'en'): string {
  return `${uiMonthName(month, lang)} ${year}`
}

/** "Week 46" / "KW 46" */
export function formatWeekLabel(week: number, lang: Language = 'en'): string {
  return lang === 'de' ? `KW ${week}` : `Week ${week}`
}

/** "09.11.2026" */
export function formatDateDe(date: IsoDate): string {
  return `${date.slice(8, 10)}.${date.slice(5, 7)}.${date.slice(0, 4)}`
}
