import { resolveTarget, subPositionPart, targetKey } from '../projects/targets'
import type { AppData, BookedItem, BookingLine, BookingRecord, Hc, IsoDate } from '../types'
import { newId } from '../util/id'
import { bookedHc, bookedIndex, type BookedIndex } from './booked'
import { collectBookingItems } from './items'
import { correctedRecordIds } from './links'
import { periodLabel, type BookingPeriod } from './period'
import { targetLines } from './spellingLines'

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
  /** Set for hours of a sub-position. */
  subPositionId?: string
  /** 'week' for week-level hours (dated on their segment start), absent for day hours. */
  scope?: 'week'
  /** Hours booked in SAP for this date, project and scope. */
  bookedHc: Hc
  /** Hours assigned now. */
  currentHc: Hc
  /** bookedHc - currentHc, always > 0. */
  diffHc: Hc
}

/** Every (date, target, scope) in the range with more booked than assigned now, by date. */
export function bookingDifferences(
  data: AppData,
  range: { from: IsoDate; to: IsoDate },
  index: BookedIndex = bookedIndex(data.bookings)
): BookingDifference[] {
  const { warnings } = collectBookingItems(data, range, true, index)
  const out: BookingDifference[] = []
  for (const w of warnings) {
    if (w.kind !== 'bookedMoreThanAllocated' || w.date === undefined || !w.hc) continue
    const booked = bookedHc(index, w.date, targetKey(w), w.scope ?? 'day')
    out.push({
      date: w.date,
      projectId: w.projectId,
      ...subPositionPart(w),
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
 * difference and one negative line per (known) target, labelled with the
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
    ...subPositionPart(d),
    hc: -d.diffHc,
    ...(d.scope ? { scope: d.scope } : {})
  }))
  const perTarget = new Map<string, { date: IsoDate; hc: Hc }[]>()
  for (const d of differences) {
    const key = targetKey(d)
    perTarget.set(key, [...(perTarget.get(key) ?? []), { date: d.date, hc: -d.diffHc }])
  }
  const projects = new Map(data.projects.projects.map((p) => [p.id, p]))
  const categories = new Map(data.projects.categories.map((c) => [c.id, c]))
  const lines: BookingLine[] = []
  for (const [key, entries] of perTarget) {
    const target = resolveTarget(projects, key)
    if (!target) continue
    const { project, subPosition } = target
    const category = categories.get(project.categoryId)
    lines.push(
      ...targetLines(data.settings, label, project, category, subPosition, period.range, entries)
    )
  }
  return {
    id: newId('bkg'),
    createdAt: nowIso,
    from: period.range.from,
    to: period.range.to,
    periodLabel: label,
    // The records whose booked hours this lowers (taking them back takes this back too).
    corrects: correctedRecordIds(data.bookings.records, items),
    lines,
    items
  }
}

export { dependentCorrections, isCorrectionRecord } from './links'
