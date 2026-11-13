import type { IsoDate } from '../types'
import { parseIsoDate, weekdayIndex } from './dates'

/** Display formatting of dates, weekday and month names (English UI, German for SAP labels). */

/** English weekday names, Monday first (index = WeekdayIndex). */
export const WEEKDAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const
export const WEEKDAY_LONG = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday'
] as const

const MONTHS: Record<'de' | 'en', string[]> = {
  en: [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December'
  ],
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

/** Month name for month 1..12. */
export function monthName(month: number, lang: 'de' | 'en'): string {
  return MONTHS[lang][month - 1] ?? ''
}

/** Three-letter English month name ("Aug"). */
export function monthShort(month: number): string {
  return monthName(month, 'en').slice(0, 3)
}

/** "Mon 9 Nov" */
export function formatDateShort(date: IsoDate): string {
  const { month, day } = parseIsoDate(date)
  return `${WEEKDAY_SHORT[weekdayIndex(date)]} ${day} ${monthShort(month)}`
}

/** "Monday, 9 November 2026" */
export function formatDateLong(date: IsoDate): string {
  const { year, month, day } = parseIsoDate(date)
  return `${WEEKDAY_LONG[weekdayIndex(date)]}, ${day} ${monthName(month, 'en')} ${year}`
}

/** "09.11.2026" */
export function formatDateDe(date: IsoDate): string {
  return `${date.slice(8, 10)}.${date.slice(5, 7)}.${date.slice(0, 4)}`
}
