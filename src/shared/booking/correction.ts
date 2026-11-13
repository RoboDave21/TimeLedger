import type { AppData, BookedItem, BookingLine, BookingRecord, Hc, IsoDate } from '../types'
import { newId } from '../util/id'
import { bookedHc, bookedIndex, bookedKey, type BookedIndex } from './booked'
import { collectBookingItems } from './items'
import { bookingLine } from './line'
import { periodLabel, type BookingPeriod } from './period'

/**
 * Hours that were booked in SAP and later reduced or removed in TimeLedger,
 * and the "correcting" booking record that makes the app agree with SAP again
 * once the user has corrected SAP by hand. A correcting record holds only
 * negative items: added to the booked index it lowers the booked hours to the
 * current values. See docs/features/booking-logic.md.
 */

export interface BookingDifference {
  date: IsoDate
  projectId: string
  /** 'week' for week-level hours (dated on their segment start), absent for day hours. */
  scope?: 'week'
  /** Hours booked in SAP for this date, project and scope. */
  bookedHc: Hc
  /** Hours assigned now. */
  currentHc: Hc
  /** bookedHc - currentHc, always > 0. */
  diffHc: Hc
}

/** Every (date, project, scope) in the range with more booked than assigned now, by date. */
export function bookingDifferences(
  data: AppData,
  range: { from: IsoDate; to: IsoDate },
  index: BookedIndex = bookedIndex(data.bookings)
): BookingDifference[] {
  const { warnings } = collectBookingItems(data, range, true, index)
  const out: BookingDifference[] = []
  for (const w of warnings) {
    if (w.kind !== 'bookedMoreThanAllocated' || w.date === undefined || !w.hc) continue
    const booked = bookedHc(index, w.date, w.projectId, w.scope ?? 'day')
    out.push({
      date: w.date,
      projectId: w.projectId,
      ...(w.scope ? { scope: w.scope } : {}),
      bookedHc: booked,
      currentHc: booked - w.hc,
      diffHc: w.hc
    })
  }
  return out
}

/**
 * The record that accepts the current values: one negative item per
 * difference and one negative line per (known) project, labelled with the
 * period. Returns null when there is nothing to correct.
 */
export function createCorrectionRecord(
  data: AppData,
  period: BookingPeriod,
  differences: readonly BookingDifference[],
  nowIso: string
): BookingRecord | null {
  if (differences.length === 0) return null
  const label = periodLabel(period, data.settings.booking.periodLanguage)
  const items: BookedItem[] = differences.map((d) => ({
    date: d.date,
    projectId: d.projectId,
    hc: -d.diffHc,
    ...(d.scope ? { scope: d.scope } : {})
  }))
  const perProject = new Map<string, Hc>()
  for (const d of differences) {
    perProject.set(d.projectId, (perProject.get(d.projectId) ?? 0) - d.diffHc)
  }
  const projects = new Map(data.projects.projects.map((p) => [p.id, p]))
  const categories = new Map(data.projects.categories.map((c) => [c.id, c]))
  const lines: BookingLine[] = []
  for (const [projectId, hc] of perProject) {
    const project = projects.get(projectId)
    if (!project) continue
    lines.push(bookingLine(data.settings, label, project, categories.get(project.categoryId), hc))
  }
  return {
    id: newId('bkg'),
    createdAt: nowIso,
    from: period.range.from,
    to: period.range.to,
    periodLabel: label,
    lines,
    items
  }
}

/** A correcting record: only negative items (written by "Accept the current values"). */
export function isCorrectionRecord(record: BookingRecord): boolean {
  return record.items.length > 0 && record.items.every((i) => i.hc < 0)
}

/**
 * Correcting records that depend on `recordId`: created after it and touching
 * one of its (date, project, scope) items. Taking a booking back must take
 * these back too, otherwise their negative hours would make more than the
 * assigned hours count as "not booked yet".
 */
export function dependentCorrections(
  records: readonly BookingRecord[],
  recordId: string
): string[] {
  const record = records.find((r) => r.id === recordId)
  if (!record || isCorrectionRecord(record)) return []
  const keyOf = (i: BookedItem): string => bookedKey(i.date, i.projectId, i.scope ?? 'day')
  const keys = new Set(record.items.map(keyOf))
  return records
    .filter(
      (r) =>
        r.id !== recordId &&
        isCorrectionRecord(r) &&
        r.createdAt >= record.createdAt &&
        r.items.some((i) => keys.has(keyOf(i)))
    )
    .map((r) => r.id)
}
