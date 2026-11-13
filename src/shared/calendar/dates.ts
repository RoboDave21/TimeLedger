import type { DateRange, IsoDate, WeekdayIndex } from '../types'

/**
 * Calendar math on IsoDate strings ('YYYY-MM-DD').
 * Everything works on integer day numbers (days since 1970-01-01), never on
 * `Date` objects, so results do not depend on time zones or DST.
 * `todayIso()` is the only function that reads the system clock.
 */

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

export function toIsoDate(year: number, month: number, day: number): IsoDate {
  return `${String(year).padStart(4, '0')}-${pad2(month)}-${pad2(day)}`
}

export function parseIsoDate(date: IsoDate): { year: number; month: number; day: number } {
  return {
    year: Number(date.slice(0, 4)),
    month: Number(date.slice(5, 7)),
    day: Number(date.slice(8, 10))
  }
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
}

export function daysInMonth(year: number, month: number): number {
  if (month === 2) return isLeapYear(year) ? 29 : 28
  return [4, 6, 9, 11].includes(month) ? 30 : 31
}

export function isValidIsoDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false
  const { year, month, day } = parseIsoDate(date)
  return month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth(year, month)
}

/** Days since 1970-01-01 (proleptic Gregorian; algorithm by H. Hinnant). */
export function toDayNumber(date: IsoDate): number {
  const { year, month, day } = parseIsoDate(date)
  const y = month <= 2 ? year - 1 : year
  const era = Math.floor(y / 400)
  const yoe = y - era * 400
  const mp = (month + 9) % 12
  const doy = Math.floor((153 * mp + 2) / 5) + day - 1
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy
  return era * 146097 + doe - 719468
}

/** Inverse of toDayNumber. */
export function fromDayNumber(n: number): IsoDate {
  const z = n + 719468
  const era = Math.floor(z / 146097)
  const doe = z - era * 146097
  const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365)
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100))
  const mp = Math.floor((5 * doy + 2) / 153)
  const day = doy - Math.floor((153 * mp + 2) / 5) + 1
  const month = mp < 10 ? mp + 3 : mp - 9
  const year = yoe + era * 400 + (month <= 2 ? 1 : 0)
  return toIsoDate(year, month, day)
}

export function addDays(date: IsoDate, n: number): IsoDate {
  return fromDayNumber(toDayNumber(date) + n)
}

/** b - a in days. */
export function diffDays(a: IsoDate, b: IsoDate): number {
  return toDayNumber(b) - toDayNumber(a)
}

/** 0 = Monday ... 6 = Sunday. */
export function weekdayIndex(date: IsoDate): WeekdayIndex {
  // 1970-01-01 was a Thursday (index 3).
  return ((((toDayNumber(date) + 3) % 7) + 7) % 7) as WeekdayIndex
}

export function isWeekend(date: IsoDate): boolean {
  return weekdayIndex(date) >= 5
}

/** Today's local calendar date. The only place that reads the system clock. */
export function todayIso(): IsoDate {
  const now = new Date()
  return toIsoDate(now.getFullYear(), now.getMonth() + 1, now.getDate())
}

/** Every date of an inclusive range (empty if from > to). */
export function eachDay(range: DateRange): IsoDate[] {
  const out: IsoDate[] = []
  const end = toDayNumber(range.to)
  for (let n = toDayNumber(range.from); n <= end; n++) out.push(fromDayNumber(n))
  return out
}

export function startOfMonth(date: IsoDate): IsoDate {
  return `${date.slice(0, 7)}-01`
}

export function endOfMonth(date: IsoDate): IsoDate {
  const { year, month } = parseIsoDate(date)
  return toIsoDate(year, month, daysInMonth(year, month))
}

/** Adds months; the day is clamped to the target month's length (Jan 31 + 1 -> Feb 28/29). */
export function addMonths(date: IsoDate, n: number): IsoDate {
  const { year, month, day } = parseIsoDate(date)
  const index = year * 12 + (month - 1) + n
  const y = Math.floor(index / 12)
  const m = index - y * 12 + 1
  return toIsoDate(y, m, Math.min(day, daysInMonth(y, m)))
}

export function yearOf(date: IsoDate): number {
  return Number(date.slice(0, 4))
}

export function minDate(a: IsoDate, b: IsoDate): IsoDate {
  return a <= b ? a : b
}

export function maxDate(a: IsoDate, b: IsoDate): IsoDate {
  return a >= b ? a : b
}

/** True if `date` lies inside the inclusive range. */
export function inRange(date: IsoDate, range: DateRange): boolean {
  return date >= range.from && date <= range.to
}

/** Intersection of `range` with `limit`; null if they do not overlap. */
export function clampRange(range: DateRange, limit: DateRange): DateRange | null {
  const from = maxDate(range.from, limit.from)
  const to = minDate(range.to, limit.to)
  return from <= to ? { from, to } : null
}
