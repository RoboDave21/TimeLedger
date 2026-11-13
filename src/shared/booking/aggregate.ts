import { eachDay } from '../calendar/dates'
import { getDayEntry } from '../rules/context'
import { computeRange } from '../rules/range'
import type { AppData, BookedItem, BookingLine, BookingRecord, Hc, IsoDate } from '../types'
import { newId } from '../util/id'
import { allocatedByProject, bookedIndex, bookedOnDate } from './booked'
import { periodLabel as labelFor, type BookingPeriod } from './period'
import { bookingText } from './text'

/**
 * Builds the SAP booking table for a period: allocations summed per project,
 * optionally minus what was already booked, plus warnings and totals.
 * See docs/features/booking-logic.md.
 */

export interface BookingWarning {
  kind: 'missingCode' | 'bookedMoreThanAllocated' | 'unknownProject'
  projectId: string
  date?: IsoDate
  hc?: Hc
}

export interface BookingPreview {
  period: BookingPeriod
  periodLabel: string
  /** one per project with hc > 0, sorted by category sortIndex then project name */
  lines: BookingLine[]
  /** per (date, project) detail behind the lines */
  items: BookedItem[]
  /** sum of lines */
  totalHc: Hc
  /** for the whole period (independent of onlyUnbooked) */
  workedHc: Hc
  allocatedHc: Hc
  unassignedHc: Hc
  /** booked hours inside the period */
  alreadyBookedHc: Hc
  /** days <= today in the period with unassignedHc > 0 */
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
  const warnings: BookingWarning[] = []
  const items: BookedItem[] = []
  let alreadyBookedHc = 0

  for (const date of eachDay(period.range)) {
    const allocated = allocatedByProject(getDayEntry(data, date))
    const booked = bookedOnDate(index, date)
    for (const hc of booked.values()) alreadyBookedHc += hc
    const projectIds = new Set([...allocated.keys(), ...(opts.onlyUnbooked ? booked.keys() : [])])
    for (const projectId of projectIds) {
      let hc = allocated.get(projectId) ?? 0
      if (opts.onlyUnbooked) {
        hc -= booked.get(projectId) ?? 0
        if (hc < 0) warnings.push({ kind: 'bookedMoreThanAllocated', projectId, date, hc: -hc })
      }
      if (hc > 0) items.push({ date, projectId, hc })
    }
  }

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

  const days = computeRange(data, period.range, today)
  let workedHc = 0
  let allocatedHc = 0
  let unassignedHc = 0
  const unassignedDates: IsoDate[] = []
  for (const d of days) {
    workedHc += d.workedHc
    allocatedHc += d.allocatedHc
    if (d.date <= today && d.unassignedHc > 0) {
      unassignedHc += d.unassignedHc
      unassignedDates.push(d.date)
    }
  }

  return {
    period,
    periodLabel: label,
    lines,
    items: knownItems,
    totalHc: lines.reduce((s, l) => s + l.hc, 0),
    workedHc,
    allocatedHc,
    unassignedHc,
    alreadyBookedHc,
    unassignedDates,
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
