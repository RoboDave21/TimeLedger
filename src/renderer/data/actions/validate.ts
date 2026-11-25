import { isValidIsoDate } from '@shared/calendar'
import type { AbsenceType, DateRange, IntervalKind } from '@shared/types'

/**
 * Input checks for actions. Invalid input is a programming error in the
 * calling screen, so these throw (a clear message beats silently bad data).
 */

export function assertDate(date: string): void {
  if (!isValidIsoDate(date)) throw new Error(`Invalid date: ${date}`)
}

export function assertRange(range: DateRange): void {
  assertDate(range.from)
  assertDate(range.to)
  if (range.from > range.to) throw new Error(`Invalid range: ${range.from} > ${range.to}`)
}

/** Hours must be whole hundredths (Hc). Balances may be negative, everything else not. */
export function assertHc(hc: number, what = 'Hours', allowNegative = false): void {
  if (!Number.isInteger(hc) || (!allowNegative && hc < 0)) {
    throw new Error(
      `${what} must be a whole number of hundredths${allowNegative ? '' : ' >= 0'}: ${hc}`
    )
  }
}

/** Clock time in minutes since midnight; 1440 (24:00) is allowed as an end time. */
export function assertClock(min: number, what: string): void {
  if (!Number.isInteger(min) || min < 0 || min > 1440)
    throw new Error(`${what} is not a valid clock time: ${min}`)
}

export const INTERVAL_KINDS: readonly IntervalKind[] = [
  'office',
  'homeoffice',
  'businessTrip',
  'passiveTravel',
  'training',
  'paidAbsence',
  'flextime',
  'vacation',
  'sick'
]

export const ABSENCE_TYPES: readonly AbsenceType[] = [
  'vacation',
  'sick',
  'flextime',
  'otherPaid',
  'shortTime',
  'training'
]

export function assertNonEmpty(text: string, what: string): string {
  const trimmed = typeof text === 'string' ? text.trim() : ''
  if (trimmed === '') throw new Error(`${what} must not be empty.`)
  return trimmed
}

/**
 * Structural equality for JSON-like values (used to skip no-op changes). Key
 * order does not matter; a key holding undefined counts as missing.
 */
export function sameJson(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false
  if (Array.isArray(a) !== Array.isArray(b)) return false
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((v, i) => sameJson(v, b[i]))
  }
  const ra = a as Record<string, unknown>
  const rb = b as Record<string, unknown>
  const keys = new Set([...Object.keys(ra), ...Object.keys(rb)])
  for (const k of keys) if (!sameJson(ra[k], rb[k])) return false
  return true
}

/** Empty or whitespace-only text is stored as "no text". */
export function optionalText(text: string | undefined): string | undefined {
  return text === undefined || text.trim() === '' ? undefined : text
}
