import type { AppData, BookedItem, BookingLine, BookingRecord, Hc, IsoDate } from '../types'
import { newId } from '../util/id'
import { bookedIndex } from './booked'
import { collectBookingItems, type BookingWarning } from './items'
import { periodTotals } from './periodTotals'
import { periodLabel as labelFor, type BookingPeriod } from './period'
import { bookingText } from './text'

/**
 * Builds the SAP booking table for a period: allocations (day and week-level)
 * summed per project, optionally minus what was already booked, plus warnings
 * and totals. See docs/features/booking-logic.md.
 */

export type { BookingWarning } from './items'

export interface BookingPreview {
  period: BookingPeriod
  periodLabel: string
  /** one per project with hc > 0, sorted by category sortIndex then project name */
  lines: BookingLine[]
  /** per (date, project, scope) detail behind the lines */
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

  // Sum items per project; unknown projects are reported and left out.
  const perProject = new Map<string, Hc>()
  const knownItems: BookedItem[] = []
  const unknown = new Map<string, Hc>()
  for (const item of items) {
    if (projects.has(item.projectId)) {
      knownItems.push(item)
      perProject.set(item.projectId, (perProject.get(item.projectId) ?? 0) + item.hc)
    } else {
      unknown.set(item.projectId, (unknown.get(item.projectId) ?? 0) + item.hc)
    }
  }
  for (const [projectId, hc] of unknown) warnings.push({ kind: 'unknownProject', projectId, hc })

  const categories = new Map(data.projects.categories.map((c) => [c.id, c]))
  const { profile } = data.settings
  const lines: BookingLine[] = []
  for (const [projectId, hc] of perProject) {
    const project = projects.get(projectId)
    if (!project) continue
    if (project.code.trim() === '') warnings.push({ kind: 'missingCode', projectId, hc })
    lines.push({
      projectId,
      name: project.name,
      sendingCostCenter: profile.costCenter,
      activityType: profile.activityType,
      receiver: project.code.trim(),
      hc,
      unit: 'h',
      personnelNo: profile.personnelNo,
      text: bookingText(data.settings, label, project, categories.get(project.categoryId))
    })
  }
  const sortKey = (projectId: string): number => {
    const p = projects.get(projectId)
    return (p && categories.get(p.categoryId)?.sortIndex) ?? Number.MAX_SAFE_INTEGER
  }
  lines.sort((a, b) => sortKey(a.projectId) - sortKey(b.projectId) || a.name.localeCompare(b.name))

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
