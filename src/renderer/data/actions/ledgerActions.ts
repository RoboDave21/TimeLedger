import { cleanDocumentNo, takeBackRecords } from '@shared/booking'
import { austrianHolidays, ensureHolidayYear } from '@shared/calendar'
import type { Adjustment, AppData, BookingRecord, Hc, Holiday, IsoDate } from '@shared/types'
import { newId } from '@shared/util'
import { commit, commitSilently } from '../history'
import { assertDate, assertHc, assertNonEmpty, sameJson } from './validate'

/** Actions for holidays.json, adjustments.json and bookings.json. */

// ---- Holidays ---------------------------------------------------------------

/** Pure: generates every missing holiday year (existing years, even empty ones, are kept). */
export function withHolidayYears(data: AppData, years: number[]): AppData {
  let holidays = data.holidays
  for (const y of years) holidays = ensureHolidayYear(holidays, y)
  return holidays === data.holidays ? data : { ...data, holidays }
}

/**
 * Makes sure the holiday list of each year exists (generated from the Austrian
 * calendar). Not an undo step: screens call it when they show a year.
 */
export function ensureHolidayYears(years: number[]): boolean {
  return commitSilently((data) => withHolidayYears(data, years))
}

function withHolidayList(data: AppData, year: string, list: Holiday[]): AppData {
  return { ...data, holidays: { ...data.holidays, [year]: list } }
}

/** Adds a holiday, or renames the one already on that date. */
export function addHoliday(holiday: Holiday): boolean {
  assertDate(holiday.date)
  const name = assertNonEmpty(holiday.name, 'Holiday name')
  const year = holiday.date.slice(0, 4)
  return commit('addHoliday', (data) => {
    const base = ensureHolidayYear(data.holidays, Number(year))[year]
    const existing = base.find((h) => h.date === holiday.date)
    if (existing?.name === name && data.holidays[year]) return data
    const list = [...base.filter((h) => h.date !== holiday.date), { date: holiday.date, name }]
    return withHolidayList(
      data,
      year,
      list.sort((a, b) => (a.date < b.date ? -1 : 1))
    )
  })
}

export function removeHoliday(date: IsoDate): boolean {
  assertDate(date)
  const year = date.slice(0, 4)
  return commit('removeHoliday', (data) => {
    const list = data.holidays[year]
    if (!list?.some((h) => h.date === date)) return data
    return withHolidayList(
      data,
      year,
      list.filter((h) => h.date !== date)
    )
  })
}

/** Replaces a year's holiday list with the built-in calendar (undoes manual edits). */
export function regenerateHolidayYear(year: number): boolean {
  if (!Number.isInteger(year) || year < 1900 || year > 9999)
    throw new Error(`Invalid year: ${year}`)
  return commit('resetHolidays', (data) => {
    const generated = austrianHolidays(year)
    if (sameJson(generated, data.holidays[String(year)])) return data
    return withHolidayList(data, String(year), generated)
  })
}

// ---- Adjustments (manual balance corrections) ------------------------------

export type AdjustmentKind = 'flextime' | 'vacation'

export interface AdjustmentInput {
  date: IsoDate
  /** Positive adds to the balance, negative subtracts. */
  hc: Hc
  note: string
}

function checkAdjustment(input: Partial<AdjustmentInput>): void {
  if (input.date !== undefined) assertDate(input.date)
  if (input.hc !== undefined) assertHc(input.hc, 'Correction', true)
}

function withAdjustments(data: AppData, kind: AdjustmentKind, list: Adjustment[]): AppData {
  return { ...data, adjustments: { ...data.adjustments, [kind]: list } }
}

/** Adds a correction and returns its id. */
export function addAdjustment(kind: AdjustmentKind, input: AdjustmentInput): string {
  checkAdjustment(input)
  const adjustment: Adjustment = {
    id: newId('adj'),
    date: input.date,
    hc: input.hc,
    note: input.note.trim()
  }
  commit('addCorrection', (data) =>
    withAdjustments(data, kind, [...data.adjustments[kind], adjustment])
  )
  return adjustment.id
}

export function updateAdjustment(
  kind: AdjustmentKind,
  id: string,
  patch: Partial<AdjustmentInput>
): boolean {
  checkAdjustment(patch)
  return commit('editCorrection', (data) => {
    const list = data.adjustments[kind]
    const index = list.findIndex((a) => a.id === id)
    if (index < 0) return data
    const updated = { ...list[index], ...patch }
    if (sameJson(updated, list[index])) return data
    return withAdjustments(
      data,
      kind,
      list.map((a, i) => (i === index ? updated : a))
    )
  })
}

export function removeAdjustment(kind: AdjustmentKind, id: string): boolean {
  return commit('removeCorrection', (data) => {
    const list = data.adjustments[kind]
    if (!list.some((a) => a.id === id)) return data
    return withAdjustments(
      data,
      kind,
      list.filter((a) => a.id !== id)
    )
  })
}

// ---- SAP bookings -----------------------------------------------------------

/** Stores a booking marked as "entered in SAP" (build it with createBookingRecord). */
export function addBookingRecord(record: BookingRecord): boolean {
  assertDate(record.from)
  assertDate(record.to)
  return commit('markBooked', (data) => {
    if (data.bookings.records.some((r) => r.id === record.id)) return data
    return { ...data, bookings: { ...data.bookings, records: [...data.bookings.records, record] } }
  })
}

/**
 * Sets (or with an empty text removes) the SAP document number of a booking
 * record. Returns false when the record is unknown or nothing changed.
 */
export function setBookingDocumentNo(id: string, documentNo: string): boolean {
  const value = cleanDocumentNo(documentNo)
  return commit('editDocumentNo', (data) => {
    const records = data.bookings.records
    const record = records.find((r) => r.id === id)
    if (!record || record.documentNo === value) return data
    const next: BookingRecord = { ...record, documentNo: value }
    if (value === undefined) delete next.documentNo
    return {
      ...data,
      bookings: { ...data.bookings, records: records.map((r) => (r.id === id ? next : r)) }
    }
  })
}

export function removeBookingRecord(id: string): boolean {
  return commit('removeBooking', (data) => {
    const records = data.bookings.records
    if (!records.some((r) => r.id === id)) return data
    return { ...data, bookings: { ...data.bookings, records: records.filter((r) => r.id !== id) } }
  })
}

/**
 * Takes booking records back in one undo step: the corrections that go with
 * them are removed or reduced (`takeBackRecords` in @shared/booking).
 */
export function takeBackBookingRecords(ids: readonly string[]): boolean {
  return commit('removeBooking', (data) => {
    const { records, removed, reduced } = takeBackRecords(data.bookings.records, ids)
    if (removed.length === 0 && reduced.length === 0) return data
    return { ...data, bookings: { ...data.bookings, records } }
  })
}
