import type { Language } from '../types'

/**
 * Weekday and month names for the user interface in both languages. German
 * follows Austrian usage ("Jänner", short "Jän"). The SAP booking text has its
 * own month names (`monthName` in dateFormat.ts, standard German "Januar"),
 * which must not change with the UI language.
 */

/** Short weekday names, Monday first (index = WeekdayIndex). */
export const WEEKDAY_SHORT_BY_LANG: Record<Language, readonly string[]> = {
  en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  de: ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']
}

/** Full weekday names, Monday first. */
export const WEEKDAY_LONG_BY_LANG: Record<Language, readonly string[]> = {
  en: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
  de: ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag']
}

/** Month names of the UI, January first. */
export const UI_MONTHS: Record<Language, readonly string[]> = {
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
    'Jänner',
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

/** Short month names of the UI (no trailing dot), January first. */
export const UI_MONTHS_SHORT: Record<Language, readonly string[]> = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  de: ['Jän', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez']
}
