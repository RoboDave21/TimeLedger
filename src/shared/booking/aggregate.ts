import { resolveTarget, splitTargetKey, targetKey } from '../projects/targets'
import type {
  AppData,
  BookedItem,
  BookingLine,
  BookingRecord,
  Hc,
  IsoDate,
  Project
} from '../types'
import { newId } from '../util/id'
import { bookedIndex } from './booked'
import { collectBookingItems, type BookingWarning } from './items'
import { periodTotals } from './periodTotals'
import { periodLabel as labelFor, type BookingPeriod } from './period'
import { targetLines } from './spellingLines'

/**
 * Builds the SAP booking table for a period: allocations (day and week-level)
 * summed per target (a project, or one of its sub-positions: one line each;
 * two when the period spans a change of the receiver's spelling, see
 * spellingLines.ts), optionally minus what was already booked, plus warnings
 * and totals. See docs/features/booking-logic.md.
 */

export type { BookingWarning } from './items'

export interface BookingPreview {
  period: BookingPeriod
  periodLabel: string
  /**
   * one per target with hc > 0, sorted by category sortIndex, project name,
   * then the project's own line before its sub-positions in their order
   */
  lines: BookingLine[]
  /** per (date, target, scope) detail behind the lines */
  items: BookedItem[]
  /** sum of lines */
  totalHc: Hc
  /** for the whole period (independent of onlyUnbooked); worked = without doctor's visits */
  workedHc: Hc
  allocatedHc: Hc
  unassignedHc: Hc
  /** booked hours inside the period */
  alreadyBookedHc: Hc
  /** days <= today with unassigned hours, in week segments that still have a rest */
  unassignedDates: IsoDate[]
  warnings: BookingWarning[]
}

export function buildBooking(
  data: AppData,
  period: BookingPeriod,
  opts: { onlyUnbooked: boolean },
  today: IsoDate
): BookingPreview {
  const label = labelFor(period, data.settings.booking.periodLanguage)
  const index = bookedIndex(data.bookings)
  const projects = new Map(data.projects.projects.map((p) => [p.id, p]))
  const { items, warnings, alreadyBookedHc } = collectBookingItems(
    data,
    period.range,
    opts.onlyUnbooked,
    index
  )

  // Sum items per target; unknown projects / sub-positions are reported and left out.
  const perTarget = new Map<string, Hc>()
  const knownItems: BookedItem[] = []
  const itemsOf = new Map<string, BookedItem[]>()
  const unknown = new Map<string, Hc>()
  for (const item of items) {
    const key = targetKey(item)
    const map = resolveTarget(projects, key)?.known ? perTarget : unknown
    if (map === perTarget) {
      knownItems.push(item)
      itemsOf.set(key, [...(itemsOf.get(key) ?? []), item])
    }
    map.set(key, (map.get(key) ?? 0) + item.hc)
  }
  for (const [key, hc] of unknown) {
    warnings.push({ kind: 'unknownProject', ...splitTargetKey(key), hc })
  }

  const categories = new Map(data.projects.categories.map((c) => [c.id, c]))
  const lines: BookingLine[] = []
  for (const [key, hc] of perTarget) {
    const target = resolveTarget(projects, key)
    if (!target) continue
    const { project, subPosition } = target
    if (project.code.trim() === '') {
      warnings.push({ kind: 'missingCode', ...splitTargetKey(key), hc })
    }
    const category = categories.get(project.categoryId)
    // The receiver as SAP spelled it then (two lines when the period spans a change).
    lines.push(
      ...targetLines(
        data.settings,
        label,
        project,
        category,
        subPosition,
        period.range,
        itemsOf.get(key) ?? []
      )
    )
  }
  // Stable: two lines of one target stay in date order.
  lines.sort(lineOrder(data, projects))

  const totals = periodTotals(data, period.range, today)

  return {
    period,
    periodLabel: label,
    lines,
    items: knownItems,
    totalHc: lines.reduce((s, l) => s + l.hc, 0),
    ...totals,
    alreadyBookedHc,
    warnings
  }
}

/** Category order, project name, then the project's own line and its sub-positions in order. */
function lineOrder(
  data: AppData,
  projects: ReadonlyMap<string, Project>
): (a: BookingLine, b: BookingLine) => number {
  const categories = new Map(data.projects.categories.map((c) => [c.id, c]))
  const sortKey = (projectId: string): number => {
    const p = projects.get(projectId)
    return (p && categories.get(p.categoryId)?.sortIndex) ?? Number.MAX_SAFE_INTEGER
  }
  const subIndex = (l: BookingLine): number =>
    l.subPositionId
      ? (projects.get(l.projectId)?.subPositions ?? []).findIndex((s) => s.id === l.subPositionId)
      : -1
  return (a, b) =>
    sortKey(a.projectId) - sortKey(b.projectId) ||
    a.name.localeCompare(b.name) ||
    a.projectId.localeCompare(b.projectId) ||
    subIndex(a) - subIndex(b)
}

/** Snapshot of a preview as "entered in SAP". */
export function createBookingRecord(preview: BookingPreview, nowIso: string): BookingRecord {
  return {
    id: newId('bkg'),
    createdAt: nowIso,
    from: preview.period.range.from,
    to: preview.period.range.to,
    periodLabel: preview.periodLabel,
    lines: preview.lines.map((l) => ({ ...l })),
    items: preview.items.map((i) => ({ ...i }))
  }
}
