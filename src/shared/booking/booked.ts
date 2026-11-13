import type { Allocation, BookingsDoc, DayEntry, Hc, IsoDate } from '../types'

/**
 * What was already booked in SAP, summed over all booking records, and the
 * booking state of a day (or of a week segment's week-level hours) compared
 * with the current allocations. Booked items carry a scope: day allocations
 * (no scope, also every record written before week-level hours existed) and
 * week-level allocations (`scope: 'week'`, dated on the segment start) are
 * tracked separately, even for the same project on the same date.
 */

/** Booked hours keyed by bookedKey(date, projectId, scope). */
export type BookedIndex = Map<string, Hc>

export type DayBookingStatus = 'none' | 'partial' | 'booked' | 'changed'

/** 'day' = a day allocation, 'week' = a week-level allocation dated on its segment start. */
export type BookedScope = 'day' | 'week'

export function bookedKey(date: IsoDate, projectId: string, scope: BookedScope = 'day'): string {
  return scope === 'week' ? `${date}|${projectId}|week` : `${date}|${projectId}`
}

export function bookedIndex(doc: BookingsDoc): BookedIndex {
  const index: BookedIndex = new Map()
  for (const record of doc.records) {
    for (const item of record.items) {
      const key = bookedKey(item.date, item.projectId, item.scope === 'week' ? 'week' : 'day')
      index.set(key, (index.get(key) ?? 0) + item.hc)
    }
  }
  return index
}

export function bookedHc(
  index: BookedIndex,
  date: IsoDate,
  projectId: string,
  scope: BookedScope = 'day'
): Hc {
  return index.get(bookedKey(date, projectId, scope)) ?? 0
}

type ByDate = Map<IsoDate, Map<string, Hc>>
// Per-date views of an index (day and week scope), built lazily once per index object.
const byDateCache = new WeakMap<BookedIndex, { day: ByDate; week: ByDate }>()

function viewsOf(index: BookedIndex): { day: ByDate; week: ByDate } {
  let views = byDateCache.get(index)
  if (views) return views
  views = { day: new Map(), week: new Map() }
  for (const [key, hc] of index) {
    if (hc === 0) continue
    const [date, projectId, scope] = key.split('|')
    const target = scope === 'week' ? views.week : views.day
    let m = target.get(date)
    if (!m) target.set(date, (m = new Map()))
    m.set(projectId, hc)
  }
  byDateCache.set(index, views)
  return views
}

/** Booked hours of one date per project (only non-zero values), for one scope. */
export function bookedOnDate(
  index: BookedIndex,
  date: IsoDate,
  scope: BookedScope = 'day'
): Map<string, Hc> {
  return viewsOf(index)[scope].get(date) ?? new Map()
}

/** Hours per project (duplicate rows summed, zeros dropped). */
export function sumByProject(allocations: readonly Allocation[] | undefined): Map<string, Hc> {
  const map = new Map<string, Hc>()
  for (const a of allocations ?? []) {
    map.set(a.projectId, (map.get(a.projectId) ?? 0) + a.hc)
  }
  for (const [k, v] of map) if (v === 0) map.delete(k)
  return map
}

/** Allocated hours of a day per project (duplicate rows summed, zeros dropped). */
export function allocatedByProject(entry: DayEntry | undefined): Map<string, Hc> {
  return sumByProject(entry?.allocations)
}

/**
 * none: nothing booked; booked: allocations and bookings match exactly;
 * changed: some project has more booked than allocated (incl. removed allocations);
 * partial: anything else (something booked, something still open).
 */
export function compareBooked(
  allocated: ReadonlyMap<string, Hc>,
  booked: ReadonlyMap<string, Hc>
): DayBookingStatus {
  if (booked.size === 0) return 'none'
  for (const [projectId, hc] of booked) {
    if (hc > (allocated.get(projectId) ?? 0)) return 'changed'
  }
  for (const [projectId, hc] of allocated) {
    if ((booked.get(projectId) ?? 0) !== hc) return 'partial'
  }
  return 'booked'
}

/** Booking state of a day's own allocations. `date` is needed when the entry no longer exists. */
export function dayBookingStatus(
  entry: DayEntry | undefined,
  index: BookedIndex,
  date: IsoDate | undefined = entry?.date
): DayBookingStatus {
  if (date === undefined) return 'none'
  return compareBooked(allocatedByProject(entry), bookedOnDate(index, date))
}

/** Booking state of a segment's week-level allocations (booked with scope 'week'). */
export function weekLevelBookingStatus(
  segmentStart: IsoDate,
  allocations: readonly Allocation[] | undefined,
  index: BookedIndex
): DayBookingStatus {
  return compareBooked(sumByProject(allocations), bookedOnDate(index, segmentStart, 'week'))
}
