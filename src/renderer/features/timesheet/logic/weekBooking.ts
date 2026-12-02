/**
 * What the booked state of a week segment says in detail (owner's decisions
 * 1A / 2A, 2026-11-26): booked hours, hours not booked yet, the cells still
 * open and the cells that differ from what was booked. Day hours and Whole
 * week (week-level) hours count alike. The state itself (`booked`,
 * `partial`, `changed`, `none`) comes from @shared/booking
 * (`segmentBookingStatusOf`); this only lists what lies behind it for the
 * tooltip of the week's label and for the header ("4.5 h not yet").
 */
import { bookedOnDate, sumByTarget, type BookedIndex, type DayBookingStatus } from '@shared/booking'
import type { Allocation, DayEntry, Hc, IsoDate } from '@shared/types'

/** One cell of the week: a target on a day, or (date null) its Whole week hours. */
export interface BookingCell {
  /** The day, or null for the Whole week cell. */
  date: IsoDate | null
  /** Target key (project, or project + sub-position). */
  key: string
  bookedHc: Hc
  nowHc: Hc
}

export interface WeekBookingDetails {
  /** All hours booked in SAP for the segment (days + Whole week). */
  bookedHc: Hc
  /** Hours on projects not booked yet (per cell: now minus booked, when more). */
  openHc: Hc
  /** Cells with booked hours (the document numbers of the booking are found by them). */
  booked: BookingCell[]
  /** Cells with more hours now than booked (never booked ones included). */
  open: BookingCell[]
  /** Booked cells whose hours differ now (removed ones included, with 0 now). */
  changed: BookingCell[]
}

/** `dates` / `entries` parallel: the segment's days; `weekAllocations`: its Whole week hours. */
export function weekBookingDetails(
  segmentStart: IsoDate,
  dates: readonly IsoDate[],
  entries: readonly (DayEntry | undefined)[],
  weekAllocations: readonly Allocation[],
  index: BookedIndex
): WeekBookingDetails {
  const result: WeekBookingDetails = {
    bookedHc: 0,
    openHc: 0,
    booked: [],
    open: [],
    changed: []
  }
  const visit = (
    date: IsoDate | null,
    now: ReadonlyMap<string, Hc>,
    booked: ReadonlyMap<string, Hc>
  ): void => {
    const keys = new Set([...now.keys(), ...booked.keys()])
    for (const key of keys) {
      const cell = { date, key, bookedHc: booked.get(key) ?? 0, nowHc: now.get(key) ?? 0 }
      result.bookedHc += cell.bookedHc
      if (cell.bookedHc > 0) result.booked.push(cell)
      if (cell.nowHc > cell.bookedHc) {
        result.openHc += cell.nowHc - cell.bookedHc
        result.open.push(cell)
      }
      if (cell.bookedHc > 0 && cell.bookedHc !== cell.nowHc) result.changed.push(cell)
    }
  }
  dates.forEach((date, i) =>
    visit(date, sumByTarget(entries[i]?.allocations), bookedOnDate(index, date))
  )
  visit(null, sumByTarget(weekAllocations), bookedOnDate(index, segmentStart, 'week'))
  return result
}

/** The mark of one hour cell (2A): only where it differs from its week's state. */
export type CellBookingMark = 'changed' | 'open' | null

/**
 * 'changed' (amber dot): the cell was booked and its hours differ now;
 * 'open' (empty ring): the cell has hours never booked although its week
 * (segment) has booked hours; null otherwise - a booked cell that matches
 * needs no mark, the week's label says it.
 */
export function cellBookingMark(hc: Hc, bookedHc: Hc, weekBooked: boolean): CellBookingMark {
  if (bookedHc > 0) return bookedHc !== hc ? 'changed' : null
  return weekBooked && hc > 0 ? 'open' : null
}

/**
 * Whether an edit of a cell asks for the short "booked hours changed" toast
 * (3A): only when it moves a booked cell away from its booked hours for the
 * first time (the cell still matched before) and its week does not already
 * say "Changed". So typing on in the same cell, or changing more cells of a
 * week already marked amber, stays quiet.
 */
export function isFirstBookedEdit(
  oldHc: Hc,
  newHc: Hc,
  bookedHc: Hc,
  weekState: DayBookingStatus
): boolean {
  return bookedHc > 0 && oldHc === bookedHc && newHc !== oldHc && weekState !== 'changed'
}

/**
 * The booked state of several week segments together (the collapsed "Whole
 * month" line, like a week's): "changed" when any week changed after
 * booking, "booked" when every week with project hours or bookings is
 * booked, "partial" when only some are, "none" when nothing is booked.
 * Weeks with nothing on projects and nothing booked do not count.
 */
export function combinedBookingStatus(
  weeks: readonly { booking: DayBookingStatus; assignedHc: Hc }[]
): DayBookingStatus {
  const counted = weeks.filter((w) => w.booking !== 'none' || w.assignedHc > 0)
  if (counted.some((w) => w.booking === 'changed')) return 'changed'
  if (counted.length > 0 && counted.every((w) => w.booking === 'booked')) return 'booked'
  return counted.some((w) => w.booking !== 'none') ? 'partial' : 'none'
}
