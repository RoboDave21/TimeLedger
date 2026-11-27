import { targetKey } from '../projects/targets'
import type { BookedItem, BookingRecord, DateRange, Hc } from '../types'
import { bookedIndex } from './booked'
import { correctionLinks, isCorrectionRecord, itemKey } from './links'

/**
 * Taking booking records back ("Take back this booking" on the SAP Booking
 * screen, and the SAP bookings import replacing an earlier import of the
 * same booking). A correcting record goes with the records it corrects; one
 * that also corrects records that stay is reduced by the hours of those
 * taken back (`corrects` keeps the others). The hours taken back form one
 * pool that the linked corrections draw from in order, so the same hours
 * never lift two corrections: taking back a positive booking never raises
 * what stays booked. Also: which records "all
 * bookings of this period" are, and what stays booked in a period.
 * Doc: docs/features/booking-logic.md ("Taking a booking back").
 */

export interface TakeBackResult {
  /** The records after taking back. */
  records: BookingRecord[]
  /** Ids removed: the ones asked for (that exist) and the corrections that went with them. */
  removed: string[]
  /** Corrections that were reduced (they also correct records that stay). */
  reduced: string[]
}

export function takeBackRecords(
  records: readonly BookingRecord[],
  ids: readonly string[]
): TakeBackResult {
  const exists = new Set(records.map((r) => r.id))
  const gone = new Set(ids.filter((id) => exists.has(id)))
  const removed = [...gone]
  const reduced: string[] = []
  const out: BookingRecord[] = []
  const pool = new Map<string, Map<string, Hc>>()
  for (const record of records)
    if (gone.has(record.id) && !isCorrectionRecord(record))
      pool.set(record.id, positiveByKey(record))
  for (const record of records) {
    if (gone.has(record.id)) continue
    if (!isCorrectionRecord(record)) {
      out.push(record)
      continue
    }
    const links = correctionLinks(records, record)
    const hit = links.filter((id) => gone.has(id))
    if (hit.length === 0) {
      out.push(record)
      continue
    }
    const left = links.filter((id) => !gone.has(id) && exists.has(id))
    const pools = hit.flatMap((id) => pool.get(id) ?? [])
    const smaller = reduceCorrection(record, pools, left)
    if (smaller) {
      out.push(smaller)
      reduced.push(record.id)
    } else removed.push(record.id)
  }
  return { records: out, removed, reduced }
}

/** The positive hours of a record per item key (what taking it back gives back). */
function positiveByKey(record: BookingRecord): Map<string, Hc> {
  const map = new Map<string, Hc>()
  for (const item of record.items)
    if (item.hc > 0) map.set(itemKey(item), (map.get(itemKey(item)) ?? 0) + item.hc)
  return map
}

/**
 * A correction without the part that lowered the records taken back: each
 * item rises by what is still in their pools on its key, at most to 0
 * (0 = dropped), and takes that out of the pools (shared by all corrections
 * of one take-back). Null when nothing is left. What the pools cannot cover
 * stays, also when no linked record is left (`corrects` then empty).
 */
function reduceCorrection(
  correction: BookingRecord,
  pools: Map<string, Hc>[],
  left: string[]
): BookingRecord | null {
  const items: BookedItem[] = []
  for (const item of correction.items) {
    const key = itemKey(item)
    let hc = item.hc
    for (const pool of pools) {
      const take = Math.min(-hc, pool.get(key) ?? 0)
      if (take <= 0) continue
      pool.set(key, (pool.get(key) ?? 0) - take)
      hc += take
    }
    if (hc < 0) items.push({ ...item, hc })
  }
  if (items.length === 0) return null
  const perTarget = new Map<string, Hc>()
  for (const item of items)
    perTarget.set(targetKey(item), (perTarget.get(targetKey(item)) ?? 0) + item.hc)
  const lines = correction.lines.flatMap((line) => {
    const hc = perTarget.get(targetKey(line)) ?? 0
    return hc < 0 ? [{ ...line, hc }] : []
  })
  return { ...correction, corrects: left, items, lines }
}

const within = (r: BookingRecord, range: DateRange): boolean =>
  r.from >= range.from && r.to <= range.to

/**
 * "Take back all bookings of this period" (the period of `record`): every
 * ordinary record whose period lies inside it, and the corrections inside
 * it that correct nothing else. `record` first.
 */
export function periodTakeBackIds(
  records: readonly BookingRecord[],
  record: BookingRecord
): string[] {
  const range = { from: record.from, to: record.to }
  const exists = new Set(records.map((r) => r.id))
  const ordinary = new Set(
    records.filter((r) => !isCorrectionRecord(r) && within(r, range)).map((r) => r.id)
  )
  ordinary.add(record.id)
  const corrections = records.filter(
    (r) =>
      isCorrectionRecord(r) &&
      within(r, range) &&
      correctionLinks(records, r).every((id) => ordinary.has(id) || !exists.has(id))
  )
  return [
    record.id,
    ...[...ordinary].filter((id) => id !== record.id),
    ...corrections.map((r) => r.id)
  ]
}

export interface BookedInRange {
  /** Booked hours on dates in the range (all records summed, per item key; only what is above 0). */
  hc: Hc
  /** Ordinary records with hours on a date in the range that still count (not corrected away). */
  records: number
}

/** What counts as booked in a range with these records. */
export function bookedInRange(records: readonly BookingRecord[], range: DateRange): BookedInRange {
  const index = bookedIndex({ records: [...records] })
  let hc = 0
  for (const [key, value] of index) {
    const date = key.slice(0, 10)
    if (value > 0 && date >= range.from && date <= range.to) hc += value
  }
  const count = records.filter(
    (r) =>
      !isCorrectionRecord(r) &&
      r.items.some(
        (i) =>
          i.hc > 0 && i.date >= range.from && i.date <= range.to && (index.get(itemKey(i)) ?? 0) > 0
      )
  ).length
  return { hc, records: count }
}
