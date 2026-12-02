import { bookedIndex, bookedOnDate } from '../../booking/booked'
import { createCorrectionRecord, type BookingDifference } from '../../booking/correction'
import { takeBackRecords } from '../../booking/takeBack'
import { targetLines } from '../../booking/spellingLines'
import { periodLabel, type BookingPeriod } from '../../booking/period'
import { eachDay } from '../../calendar/dates'
import { resolveTarget, splitTargetKey, targetKey } from '../../projects/targets'
import type { Allocation, AppData, BookedItem, BookingRecord, DayEntry, IsoDate } from '../../types'
import { newId } from '../../util/id'
import { applyProjectChanges } from './applyProjects'
import { documentNosText } from './groups'
import type { SapBookingsPlan, SapFilePlan } from './types'

/**
 * Taking over a planned SAP bookings import, all in one change (one undo
 * step): the project changes first, then per file (in date order)
 * - "Replace with SAP": every project hour of the period goes (day hours of
 *   its days, week-level hours of its week parts); "Keep": they stay;
 * - the SAP hours go in as week-level hours ("Whole week") of each week part,
 *   added to a row of the same target that is already there;
 * - "Mark as booked in SAP": one booking record with the SAP hours (so the
 *   SAP Booking screen shows them as booked; with the files' document
 *   numbers). When replacing, an earlier import of the same booking
 *   (`earlierImports`) is replaced - removed with its corrections - and
 *   whatever else was booked in the period (by hand, or a record reaching
 *   beyond it) is taken back by a correcting record linked to those records
 *   (the SAP file is what SAP has now).
 * A period imported before with "Keep" is skipped (`skipped`), and so is
 * an idle one (no readable booking line, or only copies: `idle`) - it never
 * removes hours.
 */

export interface SapApplyOptions {
  markBooked: boolean
  /** ISO timestamp for new projects and booking records. */
  nowIso: string
}

export function applySapBookingsPlan(
  data: AppData,
  plan: SapBookingsPlan,
  options: SapApplyOptions
): AppData {
  if (!plan.ready) throw new Error('The SAP bookings import is not ready')
  const { projects, keyOf } = applyProjectChanges(data, plan.changes, options.nowIso)
  let next: AppData = { ...data, projects }
  const files = plan.files
    .filter((f) => !f.skipped && !f.idle)
    .sort((a, b) => (a.range!.from < b.range!.from ? -1 : 1))
  for (const file of files) next = applyFile(next, file, keyOf, options)
  return next
}

function applyFile(
  data: AppData,
  file: SapFilePlan,
  keyOf: (target: SapFilePlan['rows'][number]['target']) => string,
  options: SapApplyOptions
): AppData {
  const range = file.range!
  let next = data
  let correction: BookingRecord | null = null
  if (file.mode === 'replace') {
    if (options.markBooked) {
      const { records } = takeBackRecords(next.bookings.records, file.earlierImports)
      next = { ...next, bookings: { ...next.bookings, records } }
      correction = takeBackBooked(next, file, options.nowIso)
    }
    next = withoutPeriodHours(next, range)
  }
  const week = { ...next.weekAllocations }
  const items: BookedItem[] = []
  for (const row of file.rows) {
    const key = keyOf(row.target)
    file.segments.forEach((segment, i) => {
      const hc = row.perSegmentHc[i]
      if (hc <= 0) return
      const start = segment.range.from
      week[start] = addHours(week[start] ?? [], key, hc)
      items.push({ date: start, ...splitTargetKey(key), hc, scope: 'week' })
    })
  }
  next = { ...next, weekAllocations: week }
  if (!options.markBooked) return next
  const records = [...next.bookings.records]
  if (correction) records.push(correction)
  if (items.length > 0) records.push(bookedRecord(next, file, items, options.nowIso))
  return { ...next, bookings: { ...next.bookings, records } }
}

/** A target's week-level row with `hc` more (a new row at the end). */
function addHours(list: Allocation[], key: string, hc: number): Allocation[] {
  const index = list.findIndex((a) => targetKey(a) === key)
  if (index < 0) return [...list, { ...splitTargetKey(key), hc }]
  return list.map((a, i) => (i === index ? { ...a, hc: a.hc + hc } : a))
}

/** Every project hour of the period removed: day hours of its days, week hours starting in it. */
export function withoutPeriodHours(data: AppData, range: { from: IsoDate; to: IsoDate }): AppData {
  const days = { ...data.days }
  for (const date of eachDay(range)) {
    const year = date.slice(0, 4)
    const entry: DayEntry | undefined = days[year]?.[date]
    if (!entry || entry.allocations.length === 0) continue
    days[year] = { ...days[year], [date]: { ...entry, allocations: [] } }
  }
  const weekAllocations = { ...data.weekAllocations }
  for (const date of Object.keys(weekAllocations))
    if (date >= range.from && date <= range.to) delete weekAllocations[date]
  return { ...data, days, weekAllocations }
}

/**
 * A correcting record (only negative items) for what is still booked in the
 * period: day items of its days, week items of its week parts. It names the
 * records it corrects (`corrects`): taking one of them back takes it back too.
 */
function takeBackBooked(data: AppData, file: SapFilePlan, nowIso: string): BookingRecord | null {
  const index = bookedIndex(data.bookings)
  const differences: BookingDifference[] = []
  const collect = (date: IsoDate, scope: 'day' | 'week') => {
    for (const [key, hc] of bookedOnDate(index, date, scope)) {
      if (hc <= 0) continue
      differences.push({
        date,
        ...splitTargetKey(key),
        ...(scope === 'week' ? { scope: 'week' as const } : {}),
        bookedHc: hc,
        currentHc: 0,
        diffHc: hc
      })
    }
  }
  for (const date of eachDay(file.range!)) collect(date, 'day')
  for (const segment of file.segments) collect(segment.range.from, 'week')
  return createCorrectionRecord(data, filePeriod(file), differences, nowIso)
}

/**
 * The booking period of a file: its kind with the days it covers (a month
 * without the edge days a week of the same import keeps, `edgeWeeks`).
 */
function filePeriod(file: SapFilePlan): BookingPeriod {
  return { kind: file.period!.kind, range: file.range! }
}

/** The booking record of a file's SAP hours: one line per target, items per week part. */
function bookedRecord(
  data: AppData,
  file: SapFilePlan,
  items: BookedItem[],
  nowIso: string
): BookingRecord {
  const period = filePeriod(file)
  const label = periodLabel(period, data.settings.booking.periodLanguage)
  const projects = new Map(data.projects.projects.map((p) => [p.id, p]))
  const categories = new Map(data.projects.categories.map((c) => [c.id, c]))
  const perTarget = new Map<string, BookedItem[]>()
  for (const item of items) {
    const key = targetKey(item)
    perTarget.set(key, [...(perTarget.get(key) ?? []), item])
  }
  // With the receiver as SAP spelled it in the period (the spellings are learned first).
  const lines = [...perTarget].flatMap(([key, list]) => {
    const target = resolveTarget(projects, key)
    if (!target) return []
    const category = categories.get(target.project.categoryId)
    const { project, subPosition } = target
    return targetLines(data.settings, label, project, category, subPosition, period.range, list)
  })
  const documentNo = documentNosText(file.sources)
  return {
    id: newId('bkg'),
    createdAt: nowIso,
    from: period.range.from,
    to: period.range.to,
    periodLabel: label,
    ...(documentNo ? { documentNo } : {}),
    lines,
    items
  }
}
