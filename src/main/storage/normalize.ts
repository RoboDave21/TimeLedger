import { normalizeCopyColumns, repairBookingRecords } from '@shared/booking'
import { defaultAppData } from '@shared/defaults'
import { cleanSapBalances } from '@shared/importers/sapImport/sapBalances'
import { normalizeSubPositionSettings } from '@shared/projects'
import type { AppData, DocTypes, IsoDate, YearDays } from '@shared/types'

/**
 * Turns whatever was read from disk (or from a backup file) into a complete
 * AppData: missing documents get their defaults, and settings are deep-merged
 * over the defaults so settings added in later versions get a sensible value.
 * Pure: no file access here.
 */

/** Raw documents as read from disk; anything may be missing or of the wrong shape. */
export type RawAppData = Partial<Record<keyof DocTypes, unknown>> & {
  days?: Record<string, unknown>
}

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Deep merge for settings: plain objects are merged key by key, everything else
 * (numbers, strings, arrays such as targetHcByWeekday) is replaced as a whole by
 * the stored value. Stored keys unknown to the defaults are kept.
 */
export function deepMerge<T>(defaults: T, stored: unknown): T {
  if (!isPlainObject(defaults) || !isPlainObject(stored)) {
    return (stored === undefined ? defaults : stored) as T
  }
  const out: Record<string, unknown> = { ...stored }
  for (const [key, def] of Object.entries(defaults)) {
    out[key] = deepMerge(def, stored[key])
  }
  return out as T
}

/** Only top-level keys are filled in (e.g. projects.json without "categories"). */
function shallowFill<T>(defaults: T, stored: unknown): T {
  return (isPlainObject(stored) ? { ...defaults, ...stored } : defaults) as T
}

export function normalizeAppData(raw: RawAppData, today: IsoDate): AppData {
  const defaults = defaultAppData(today)
  const days: Record<string, YearDays> = {}
  for (const [year, value] of Object.entries(raw.days ?? {})) {
    if (/^\d{4}$/.test(year) && isPlainObject(value)) days[year] = value as YearDays
  }
  const settings = deepMerge(defaults.settings, raw.settings)
  // Replaced as a whole: the 0.3.0 shape { prefix, defaults } becomes kinds.
  settings.subPositions = normalizeSubPositionSettings(
    isPlainObject(raw.settings) ? raw.settings.subPositions : undefined
  )
  // Only SAP's columns, in SAP order ("name" was copied up to 0.5.4).
  settings.booking.copyColumns = normalizeCopyColumns(settings.booking.copyColumns)
  return {
    settings,
    projects: shallowFill(defaults.projects, raw.projects),
    holidays: isPlainObject(raw.holidays)
      ? (raw.holidays as AppData['holidays'])
      : defaults.holidays,
    adjustments: shallowFill(defaults.adjustments, raw.adjustments),
    bookings: repairedBookings(shallowFill(defaults.bookings, raw.bookings)),
    // Added after format version 1 shipped; older folders simply have no file (= {}).
    weekAllocations: isPlainObject(raw.weekAllocations)
      ? (raw.weekAllocations as AppData['weekAllocations'])
      : defaults.weekAllocations,
    // Added with the import of old SAP statements; no file before (= {}), damaged entries dropped.
    sapBalances: cleanSapBalances(raw.sapBalances),
    days
  }
}

/**
 * Booking records with the import's "correction twins" of up to 0.5.0
 * removed (a record + a correction exactly cancelling it; see
 * `repairBookingRecords`). Damaged documents (no list) stay as they are.
 */
function repairedBookings(doc: AppData['bookings']): AppData['bookings'] {
  if (!Array.isArray(doc.records)) return doc
  return { ...doc, records: repairBookingRecords(doc.records) }
}
