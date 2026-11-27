/**
 * Building blocks of the data check (docs/features/data-storage.md "Checking
 * incoming data"). A check walks a value and throws a DataCheckError naming
 * the place ("days › 2026 › 2026-11-16 › intervals › 2 › kind") at the first
 * thing that is not what TimeLedger writes. Pure: no file access.
 */
import { isValidIsoDate } from '../calendar/dates'
import type { AbsenceType, IntervalKind } from '../types'

export class DataCheckError extends Error {
  constructor(readonly place: string) {
    super(`Invalid data at: ${place}`)
    this.name = 'DataCheckError'
  }
}

/** A place in the data, extended step by step ("days" › "2026" › ...). */
export type Place = readonly string[]

export const at = (place: Place, ...more: (string | number)[]): Place => [
  ...place,
  // Positions in lists are shown counting from 1, as a person counts.
  ...more.map((m) => (typeof m === 'number' ? String(m + 1) : m))
]

export function fail(place: Place): never {
  throw new DataCheckError(place.join(' › '))
}

export type Obj = Record<string, unknown>

export const isObj = (v: unknown): v is Obj =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

export function obj(v: unknown, place: Place): Obj {
  return isObj(v) ? v : fail(place)
}

export function list(v: unknown, place: Place): unknown[] {
  return Array.isArray(v) ? v : fail(place)
}

export function str(v: unknown, place: Place): string {
  return typeof v === 'string' ? v : fail(place)
}

export function optStr(v: unknown, place: Place): void {
  if (v !== undefined) str(v, place)
}

export function optBool(v: unknown, place: Place): void {
  if (v !== undefined && typeof v !== 'boolean') fail(place)
}

/** A whole number (hundredths of an hour, minutes, an index). */
export function int(v: unknown, place: Place): number {
  return typeof v === 'number' && Number.isSafeInteger(v) ? v : fail(place)
}

/** A whole number >= 0 (hours worked, assigned, absent). */
export function count(v: unknown, place: Place): number {
  const n = int(v, place)
  return n >= 0 ? n : fail(place)
}

export function optCount(v: unknown, place: Place): void {
  if (v !== undefined) count(v, place)
}

/** A real calendar date "YYYY-MM-DD" (no 31 February). */
export function date(v: unknown, place: Place): string {
  return typeof v === 'string' && isValidIsoDate(v) ? v : fail(place)
}

/** Minutes since midnight, 0 (00:00) to 1440 (24:00). */
export function clock(v: unknown, place: Place): number {
  const n = int(v, place)
  return n >= 0 && n <= 1440 ? n : fail(place)
}

/** One of the given words. */
export function oneOf<T extends string>(v: unknown, words: readonly T[], place: Place): T {
  return words.includes(v as T) ? (v as T) : fail(place)
}

export const YEAR_RE = /^\d{4}$/

/** Colours are only ever "#rgb", "#rgba", "#rrggbb" or "#rrggbbaa" (never CSS like url(...)). */
export const HEX_COLOR_RE = /^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i

export function optColor(v: unknown, place: Place): void {
  if (v !== undefined && !(typeof v === 'string' && HEX_COLOR_RE.test(v))) fail(place)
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
