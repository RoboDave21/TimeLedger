import { addDays, daysInMonth, toIsoDate } from '../../calendar/dates'
import { mondayOfIsoWeek, weeksInIsoYear } from '../../calendar/isoWeek'
import {
  otherSegmentOf,
  weekSegmentOf,
  weekSegmentsOfMonth,
  type WeekSegment
} from '../../calendar/monthSegments'
import type { BookingPeriod } from '../../booking/period'
import type { DateRange } from '../../types'
import type { SapPeriod, SapPeriodGuess } from './types'

/**
 * The period an SAP bookings file was booked for: a month or an ISO calendar
 * week. The user always confirms it; a suggestion comes from the file name
 * ("Buchungen_2026-09.TXT", "KW37_2026", "Okt_2026") or else from the booking
 * texts ("Muster: September 2026"). Also: the days a period covers and the
 * week parts (Timesheet segments) its hours go to.
 */

const LETTER = 'A-Za-zÄÖÜäöüß'

/** Month names and abbreviations, German and English, lower case -> month. */
const MONTH_WORDS: Record<string, number> = {
  jänner: 1, januar: 1, january: 1, jän: 1, jan: 1,
  februar: 2, february: 2, feb: 2,
  märz: 3, maerz: 3, march: 3, mär: 3, mar: 3, mrz: 3,
  april: 4, apr: 4,
  mai: 5, may: 5,
  juni: 6, june: 6, jun: 6,
  juli: 7, july: 7, jul: 7,
  august: 8, aug: 8,
  september: 9, sept: 9, sep: 9,
  oktober: 10, october: 10, okt: 10, oct: 10,
  november: 11, nov: 11,
  dezember: 12, december: 12, dez: 12, dec: 12
} // prettier-ignore

/** The app's own week label in booking texts: "KW34 August 2026" (month of the week's Thursday). */
const WEEK_MONTH = new RegExp(String.raw`KW\s*(\d{1,2})\s+[${LETTER}]+\.?\s+(\d{4})(?!\d)`, 'i')
const WEEK_FIRST = /KW\s*[-_.]?\s*(\d{1,2})[\s_\-./]*(\d{4})(?!\d)/i
const YEAR_WEEK = /(?<!\d)(\d{4})[\s_\-./]*KW\s*(\d{1,2})(?!\d)/i
const YEAR_MONTH = /(?<!\d)(\d{4})[-_.](\d{1,2})(?!\d)/
const MONTH_YEAR = /(?<!\d)(\d{1,2})[-_.](\d{4})(?!\d)/
const NAME_YEAR = new RegExp(
  `(?<![${LETTER}])([${LETTER}]{3,9})\\.?[\\s_\\-.]*(\\d{4})(?!\\d)`,
  'g'
)

/** A period named in a text, or null. */
export function periodInText(text: string): SapPeriod | null {
  let m = WEEK_MONTH.exec(text) ?? WEEK_FIRST.exec(text)
  if (m && validWeek(+m[2], +m[1])) return { kind: 'week', year: +m[2], week: +m[1] }
  m = YEAR_WEEK.exec(text)
  if (m && validWeek(+m[1], +m[2])) return { kind: 'week', year: +m[1], week: +m[2] }
  for (const n of text.matchAll(NAME_YEAR)) {
    const month = MONTH_WORDS[n[1].toLowerCase()]
    if (month && validYear(+n[2])) return { kind: 'month', year: +n[2], month }
  }
  m = YEAR_MONTH.exec(text)
  if (m && validMonth(+m[1], +m[2])) return { kind: 'month', year: +m[1], month: +m[2] }
  m = MONTH_YEAR.exec(text)
  if (m && validMonth(+m[2], +m[1])) return { kind: 'month', year: +m[2], month: +m[1] }
  return null
}

/** The suggestion: the file name first, else the period most booking texts name. */
export function guessPeriod(file: string, texts: readonly string[]): SapPeriodGuess | null {
  const fromName = periodInText(file.replace(/\.[A-Za-z0-9]{1,4}$/, ''))
  if (fromName) return { period: fromName, source: 'fileName' }
  const counts = new Map<string, { period: SapPeriod; count: number }>()
  for (const text of texts) {
    const period = periodInText(text)
    if (!period) continue
    const key = periodKey(period)
    const entry = counts.get(key) ?? { period, count: 0 }
    entry.count++
    counts.set(key, entry)
  }
  let best: { period: SapPeriod; count: number } | undefined
  for (const entry of counts.values()) if (!best || entry.count > best.count) best = entry
  return best ? { period: best.period, source: 'text' } : null
}

function validYear(year: number): boolean {
  return year >= 1990 && year <= 2100
}

function validMonth(year: number, month: number): boolean {
  return validYear(year) && month >= 1 && month <= 12
}

function validWeek(year: number, week: number): boolean {
  return validYear(year) && week >= 1 && week <= weeksInIsoYear(year)
}

/** True for a month 1..12 or a week that exists in its ISO year. */
export function isValidPeriod(period: SapPeriod): boolean {
  return period.kind === 'month'
    ? validMonth(period.year, period.month)
    : validWeek(period.year, period.week)
}

/** "2026-09" / "2026-W37" - for maps and comparisons. */
export function periodKey(period: SapPeriod): string {
  return period.kind === 'month'
    ? `${period.year}-${String(period.month).padStart(2, '0')}`
    : `${period.year}-W${String(period.week).padStart(2, '0')}`
}

/**
 * The days a period covers: every day of the month, or Monday..Sunday of
 * the week (also when the week reaches into a neighbouring month).
 */
export function periodRange(period: SapPeriod): DateRange {
  if (period.kind === 'month') {
    const { year, month } = period
    return { from: toIsoDate(year, month, 1), to: toIsoDate(year, month, daysInMonth(year, month)) }
  }
  const from = mondayOfIsoWeek(period.year, period.week)
  return { from, to: addDays(from, 6) }
}

/**
 * The week parts the period's hours go to: the month's week segments, or the
 * week's one segment (two when the week spans two months).
 */
export function periodSegments(period: SapPeriod): WeekSegment[] {
  if (period.kind === 'month') return weekSegmentsOfMonth(period.year, period.month)
  const first = weekSegmentOf(mondayOfIsoWeek(period.year, period.week))
  const other = otherSegmentOf(first)
  return other ? [first, other] : [first]
}

/** As a booking period (for the booking label and the booked record). */
export function bookingPeriodOf(period: SapPeriod): BookingPeriod {
  return { kind: period.kind, range: periodRange(period) }
}

export function rangesOverlap(a: DateRange, b: DateRange): boolean {
  return a.from <= b.to && b.from <= a.to
}
