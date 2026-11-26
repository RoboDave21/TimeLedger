import type { BookingRecord, Hc } from '../types'
import { isCorrectionRecord, itemKey } from './links'

/**
 * One-off repair of booking records written before corrections stored what
 * they correct (up to 0.5.0): the SAP bookings import, run again for a
 * period that was already marked as booked, wrote a correction that exactly
 * cancels the earlier record next to the new one. The history then showed
 * the booking twice, once as "Correction", and taking it back did not work.
 * Such a pair - an ordinary record X and an older-style correction (no
 * `corrects`) created after X for the same from / to whose items are
 * exactly X's items negated - is removed. Together they count 0 hours, so
 * the booked state does not change. Every other correction stays.
 * Applied on load (pure; the data folder keeps the pairs until bookings.json
 * is saved next, and the start-up backup has them).
 * Doc: docs/features/data-storage.md ("bookings.json").
 */
export function repairBookingRecords(records: readonly BookingRecord[]): BookingRecord[] {
  const drop = new Set<string>()
  const corrections = records
    .filter((r) => !r.corrects && isCorrectionRecord(r))
    .sort((a, b) => (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0))
  for (const correction of corrections) {
    const negated = sums(correction.items, -1)
    // The latest matching record before it that no other correction took.
    const twin = records
      .filter(
        (r) =>
          !drop.has(r.id) &&
          !isCorrectionRecord(r) &&
          r.from === correction.from &&
          r.to === correction.to &&
          r.createdAt < correction.createdAt &&
          sameSums(sums(r.items, 1), negated)
      )
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0))[0]
    if (!twin) continue
    drop.add(twin.id)
    drop.add(correction.id)
  }
  return drop.size === 0 ? [...records] : records.filter((r) => !drop.has(r.id))
}

function sums(items: BookingRecord['items'], sign: 1 | -1): Map<string, Hc> {
  const map = new Map<string, Hc>()
  for (const item of items) map.set(itemKey(item), (map.get(itemKey(item)) ?? 0) + sign * item.hc)
  for (const [key, hc] of map) if (hc === 0) map.delete(key)
  return map
}

function sameSums(a: Map<string, Hc>, b: Map<string, Hc>): boolean {
  if (a.size !== b.size || a.size === 0) return false
  for (const [key, hc] of a) if (b.get(key) !== hc) return false
  return true
}
