import { targetKey } from '../projects/targets'
import type { BookedItem, BookingRecord } from '../types'
import { bookedKey } from './booked'

/**
 * Which booking records a correcting record corrects. A correcting record
 * (only negative items) lowers the booked hours of earlier records; since
 * the version after 0.5.0 it stores their ids in `corrects`. Older ones have no links: then
 * the records created strictly before it that touch one of its (date,
 * target, scope) items count as corrected (a record written in the same
 * second - the SAP bookings import's new record next to its correction - is
 * not). See docs/features/booking-logic.md ("Corrections after booking").
 */

/** A correcting record: only negative items. */
export function isCorrectionRecord(record: BookingRecord): boolean {
  return record.items.length > 0 && record.items.every((i) => i.hc < 0)
}

/** The booked-index key of an item: date, target and scope. */
export function itemKey(item: BookedItem): string {
  return bookedKey(item.date, targetKey(item), item.scope ?? 'day')
}

/**
 * The ordinary records (not corrections) with booked hours on one of the
 * (date, target, scope) keys of `items`: what a correction of these items
 * lowers. In the order of `records`.
 */
export function correctedRecordIds(
  records: readonly BookingRecord[],
  items: readonly BookedItem[]
): string[] {
  const keys = new Set(items.map(itemKey))
  return records
    .filter((r) => !isCorrectionRecord(r) && r.items.some((i) => i.hc > 0 && keys.has(itemKey(i))))
    .map((r) => r.id)
}

/** The ids a correcting record corrects: its links, or for an older one the timestamp rule above. */
export function correctionLinks(
  records: readonly BookingRecord[],
  correction: BookingRecord
): string[] {
  if (correction.corrects) return correction.corrects
  const earlier = records.filter(
    (r) => r.id !== correction.id && r.createdAt < correction.createdAt
  )
  return correctedRecordIds(earlier, correction.items)
}

/** Correcting records that correct the record `recordId` (by link, or by the older rule). */
export function dependentCorrections(
  records: readonly BookingRecord[],
  recordId: string
): string[] {
  const record = records.find((r) => r.id === recordId)
  if (!record || isCorrectionRecord(record)) return []
  return records
    .filter(
      (r) =>
        r.id !== recordId && isCorrectionRecord(r) && correctionLinks(records, r).includes(recordId)
    )
    .map((r) => r.id)
}
