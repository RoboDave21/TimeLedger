import { cleanDocumentNo, takeBackRecords } from '@shared/booking'
import type { Adjustment, AppData, BookingRecord, Hc, IsoDate } from '@shared/types'
import { newId } from '@shared/util'
import { commit } from '../history'
import { assertDate, assertHc, sameJson } from './validate'

/** Actions for adjustments.json and bookings.json (holidays: holidayActions.ts). */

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
