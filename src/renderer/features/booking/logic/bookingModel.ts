/**
 * Everything the Booking screen shows for one period, computed in one place
 * from the booking logic in @shared/booking: the table (as it will be copied),
 * what "Mark as booked" would record, the figures, and the things that need
 * attention. Pure: the screen memoises it per data change.
 */
import {
  bookingDifferences,
  buildBooking,
  cutSegmentsWithWeekHours,
  type BookedIndex,
  type BookingDifference,
  type DayBookingStatus,
  type BookingPeriod,
  type BookingPreview,
  type CutSegment
} from '@shared/booking'
import type { AppData, Hc, IsoDate } from '@shared/types'
import { applyTextOverride } from './lines'
import { overAssignedWeeks, type OverAssignedWeek } from './overAssigned'
import { reachesToday } from './periodNav'

export interface BookingOptions {
  onlyUnbooked: boolean
  /** Text for this export only; empty = use the template from the settings. */
  textOverride: string
}

/**
 * Why the table is empty: no hours on projects at all, all of them booked
 * already, or the hours left are on projects / sub-positions that no longer
 * exist (they cannot be booked; never "everything booked").
 */
export type EmptyKind = 'noHours' | 'allBooked' | 'unknownOnly' | null

/** Hours on a project or sub-position that is not in the project list (left out of the table). */
export interface UnknownTarget {
  projectId: string
  subPositionId?: string
  hc: Hc
}

export interface BookingModel {
  /** The table as shown and copied (honours "Only hours not booked yet" and the text override). */
  table: BookingPreview
  /** What "Mark as booked" records: always only the hours not booked yet, with the override. */
  toRecord: BookingPreview
  /** Lines without a receiver (cannot be booked in SAP). */
  missingReceiver: { projectId: string; hc: Hc }[]
  /** Hours on unknown projects / sub-positions (cannot be booked in SAP). */
  unknownTargets: UnknownTarget[]
  overAssigned: OverAssignedWeek[]
  /** Hours booked and later reduced or removed. */
  differences: BookingDifference[]
  /** Week segments with whole-week hours that the period cuts through. */
  cuts: CutSegment[]
  /** The period ends today or later: hours may still change. */
  stillOpen: boolean
  /** False when nothing in the period is booked (the switch makes no difference then). */
  unbookedSwitchMatters: boolean
  empty: EmptyKind
  /** Booking state of the whole period (same words as in the Timesheet). */
  status: DayBookingStatus
}

function withOverride(preview: BookingPreview, override: string): BookingPreview {
  const lines = applyTextOverride(preview.lines, override)
  return lines === preview.lines ? preview : { ...preview, lines }
}

function unknownOf(preview: BookingPreview): UnknownTarget[] {
  return preview.warnings.flatMap((w) =>
    w.kind === 'unknownProject' && (w.hc ?? 0) > 0
      ? [
          w.subPositionId
            ? { projectId: w.projectId, subPositionId: w.subPositionId, hc: w.hc ?? 0 }
            : { projectId: w.projectId, hc: w.hc ?? 0 }
        ]
      : []
  )
}

export function bookingModel(
  data: AppData,
  period: BookingPeriod,
  options: BookingOptions,
  today: IsoDate,
  index: BookedIndex
): BookingModel {
  const unbooked = buildBooking(data, period, { onlyUnbooked: true }, today)
  const table = options.onlyUnbooked
    ? unbooked
    : buildBooking(data, period, { onlyUnbooked: false }, today)
  // One note per project, also when several of its sub-positions have hours.
  const missing = new Map<string, Hc>()
  for (const w of table.warnings) {
    if (w.kind === 'missingCode')
      missing.set(w.projectId, (missing.get(w.projectId) ?? 0) + (w.hc ?? 0))
  }
  const missingReceiver = [...missing].map(([projectId, hc]) => ({ projectId, hc }))
  const unknownTargets = unknownOf(table)
  let empty: EmptyKind = null
  if (table.lines.length === 0)
    empty =
      unknownTargets.length > 0 ? 'unknownOnly' : table.allocatedHc > 0 ? 'allBooked' : 'noHours'
  const differences = bookingDifferences(data, period.range, index)
  const nothingLeft = unbooked.lines.length === 0 && unknownOf(unbooked).length === 0
  let status: DayBookingStatus = 'none'
  if (differences.length > 0) status = 'changed'
  else if (unbooked.alreadyBookedHc > 0) status = nothingLeft ? 'booked' : 'partial'
  return {
    table: withOverride(table, options.textOverride),
    toRecord: withOverride(unbooked, options.textOverride),
    missingReceiver,
    unknownTargets,
    overAssigned: overAssignedWeeks(data, period.range, today, index),
    differences,
    cuts: cutSegmentsWithWeekHours(data, period.range),
    stillOpen: reachesToday(period, today),
    unbookedSwitchMatters: table.alreadyBookedHc !== 0,
    empty,
    status
  }
}
