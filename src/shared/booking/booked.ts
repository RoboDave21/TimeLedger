import type { BookingsDoc, DayEntry, Hc, IsoDate } from '../types'

/**
 * What was already booked in SAP, summed over all booking records, and the
 * booking state of a single day compared with its current allocations.
 */

/** Booked hours keyed by bookedKey(date, projectId). */
export type BookedIndex = Map<string, Hc>

export type DayBookingStatus = 'none' | 'partial' | 'booked' | 'changed'

export function bookedKey(date: IsoDate, projectId: string): string {
  return `${date}|${projectId}`
}

export function bookedIndex(doc: BookingsDoc): BookedIndex {
  const index: BookedIndex = new Map()
  for (const record of doc.records) {
    for (const item of record.items) {
      const key = bookedKey(item.date, item.projectId)
      index.set(key, (index.get(key) ?? 0) + item.hc)
    }
  }
  return index
}

export function bookedHc(index: BookedIndex, date: IsoDate, projectId: string): Hc {
  return index.get(bookedKey(date, projectId)) ?? 0
}

// Per-date view of an index, built lazily once per index object.
const byDateCache = new WeakMap<BookedIndex, Map<IsoDate, Map<string, Hc>>>()

/** Booked hours of one date per project (only non-zero values). */
export function bookedOnDate(index: BookedIndex, date: IsoDate): Map<string, Hc> {
  let byDate = byDateCache.get(index)
  if (!byDate) {
    byDate = new Map()
    for (const [key, hc] of index) {
      if (hc === 0) continue
      const sep = key.indexOf('|')
      const d = key.slice(0, sep)
      let m = byDate.get(d)
      if (!m) byDate.set(d, (m = new Map()))
      m.set(key.slice(sep + 1), hc)
    }
    byDateCache.set(index, byDate)
  }
  return byDate.get(date) ?? new Map()
}

/** Allocated hours of a day per project (duplicate rows summed, zeros dropped). */
export function allocatedByProject(entry: DayEntry | undefined): Map<string, Hc> {
  const map = new Map<string, Hc>()
  for (const a of entry?.allocations ?? []) {
    map.set(a.projectId, (map.get(a.projectId) ?? 0) + a.hc)
  }
  for (const [k, v] of map) if (v === 0) map.delete(k)
  return map
}

/**
 * none: nothing booked; booked: allocations and bookings match exactly;
 * changed: some project has more booked than allocated (incl. removed allocations);
 * partial: anything else (something booked, something still open).
 * `date` is needed when the entry no longer exists.
 */
export function dayBookingStatus(
  entry: DayEntry | undefined,
  index: BookedIndex,
  date: IsoDate | undefined = entry?.date
): DayBookingStatus {
  if (date === undefined) return 'none'
  const booked = bookedOnDate(index, date)
  if (booked.size === 0) return 'none'
  const allocated = allocatedByProject(entry)
  for (const [projectId, hc] of booked) {
    if (hc > (allocated.get(projectId) ?? 0)) return 'changed'
  }
  for (const [projectId, hc] of allocated) {
    if ((booked.get(projectId) ?? 0) !== hc) return 'partial'
  }
  return 'booked'
}
