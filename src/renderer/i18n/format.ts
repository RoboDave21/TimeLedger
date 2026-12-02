/**
 * The ONE place components format numbers and dates for display. Everything
 * follows the UI language: German decimal comma, "42 %", "KW 46", "Mo 9.",
 * "9. – 13. Nov 2026", Austrian month names; English decimal point, "Week 46",
 * "Mon 9", "9 – 13 Nov 2026". Every range uses `dateRange` / `range` (one dash
 * style, see docs/features/languages.md). Clock times are "07:30" in both. Use `useFormat()`
 * in components and `formatFor(language)` in pure logic and tests.
 */
import {
  formatDateLong,
  formatDateRange,
  formatDateShort,
  formatDayMonthShort,
  formatDayMonthYear,
  formatDayName,
  formatMonthYear,
  formatWeekdayDay,
  formatWeekLabel,
  joinRange,
  monthShort,
  uiMonthName,
  weekdayLong,
  weekdayShort,
  type DateRangeOptions
} from '@shared/calendar'
import type { ClockMinutes, Hc, IsoDate, Language, Minutes } from '@shared/types'
import {
  decimalSeparator,
  formatClock,
  formatDuration,
  formatHc,
  formatPercent
} from '@shared/util'

export interface HoursFormatOptions {
  /** Decimals (default 2: "8.50"). */
  decimals?: 1 | 2
  /** Drop trailing zeros ("8.5", "7"). */
  trimZeros?: boolean
  /** "+1.25" for positive values. */
  showPlus?: boolean
  /** Append " h". */
  unit?: boolean
}

export interface Format {
  language: Language
  decimalSeparator: ',' | '.'
  /** 850 -> "8.50" / "8,50"; with `unit` "8.50 h". */
  hours: (hc: Hc, opts?: HoursFormatOptions) => string
  /** Like `hours` with a "+" for positive values ("+0.7"). */
  signedHours: (hc: Hc, opts?: Omit<HoursFormatOptions, 'showPlus'>) => string
  /** 42 -> "42%" / "42 %". */
  percent: (pct: number) => string
  /** 450 -> "07:30" (both languages). */
  clock: (min: ClockMinutes) => string
  /** 65 -> "1:05" (both languages). Not on the Timesheet: a duration there is `minutes`. */
  duration: (min: Minutes) => string
  /** A duration in hours and minutes: 13 -> "13 min", 75 -> "1 h 15 min", 670 -> "11 h 10 min". */
  minutes: (min: Minutes) => string
  /** "Mon 9 Nov" / "Mo 9. Nov" */
  dateShort: (date: IsoDate) => string
  /** "Monday, 9 November 2026" / "Montag, 9. November 2026" */
  dateLong: (date: IsoDate) => string
  /** "9 Nov" / "9. Nov" */
  dayAndMonth: (date: IsoDate) => string
  /** "9 Nov 2026" / "9. Nov 2026" */
  dayMonthYear: (date: IsoDate) => string
  /** "Mon 9" / "Mo 9." */
  weekdayDay: (date: IsoDate) => string
  /** "Tuesday 10 November" / "Dienstag, 10. November" */
  dayName: (date: IsoDate) => string
  /**
   * "9 – 13 Nov 2026" / "9. – 13. Nov 2026", "28 Sep – 4 Oct 2026",
   * "15 Oct 2026 – 14 Jan 2027"; `{ year: false }` where the context shows the
   * year ("9 – 13 Nov").
   */
  dateRange: (from: IsoDate, to: IsoDate, opts?: DateRangeOptions) => string
  /** Any other range with the same dash: range("KW 45", "49") -> "KW 45 – 49". */
  range: (from: string, to: string) => string
  /** "October" / "Oktober", "January" / "Jänner" */
  monthName: (month: number) => string
  /** "Oct" / "Okt" */
  monthShort: (month: number) => string
  /** "October 2026" / "Oktober 2026" */
  monthYear: (year: number, month: number) => string
  /** "Oct 2026" / "Okt 2026" */
  monthShortYear: (year: number, month: number) => string
  /** "03/2025" (the same in both languages) */
  monthNumeric: (year: number, month: number) => string
  /** "Mon" / "Mo" for a WeekdayIndex */
  weekdayShort: (weekday: number) => string
  /** "Monday" / "Montag" */
  weekdayLong: (weekday: number) => string
  /** "Week 46" / "KW 46" */
  weekLabel: (week: number) => string
}

/** "13 min", "1 h", "1 h 15 min" (the same in both languages). */
function minutesText(min: Minutes): string {
  if (min < 60) return `${min} min`
  const h = Math.floor(min / 60)
  const rest = min % 60
  return rest === 0 ? `${h} h` : `${h} h ${rest} min`
}

function makeFormat(language: Language): Format {
  const separator = decimalSeparator(language)
  const hours = (hc: Hc, opts: HoursFormatOptions = {}): string => {
    const text = formatHc(hc, { ...opts, separator })
    return opts.unit ? `${text} h` : text
  }
  return {
    language,
    decimalSeparator: separator,
    hours,
    signedHours: (hc, opts) => hours(hc, { ...opts, showPlus: true }),
    percent: (pct) => formatPercent(pct, language),
    clock: formatClock,
    duration: formatDuration,
    minutes: minutesText,
    dateShort: (d) => formatDateShort(d, language),
    dateLong: (d) => formatDateLong(d, language),
    dayAndMonth: (d) => formatDayMonthShort(d, language),
    dayMonthYear: (d) => formatDayMonthYear(d, language),
    weekdayDay: (d) => formatWeekdayDay(d, language),
    dayName: (d) => formatDayName(d, language),
    dateRange: (from, to, opts) => formatDateRange(from, to, language, opts),
    range: joinRange,
    monthName: (m) => uiMonthName(m, language),
    monthShort: (m) => monthShort(m, language),
    monthYear: (y, m) => formatMonthYear(y, m, language),
    monthShortYear: (y, m) => `${monthShort(m, language)} ${y}`,
    monthNumeric: (y, m) => `${String(m).padStart(2, '0')}/${y}`,
    weekdayShort: (i) => weekdayShort(i, language),
    weekdayLong: (i) => weekdayLong(i, language),
    weekLabel: (w) => formatWeekLabel(w, language)
  }
}

const formats = new Map<Language, Format>()

/** The formatter of a language (the same object each time). */
export function formatFor(language: Language): Format {
  let f = formats.get(language)
  if (!f) {
    f = makeFormat(language)
    formats.set(language, f)
  }
  return f
}
