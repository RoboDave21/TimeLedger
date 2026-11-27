import { isCorrectionRecord } from '../../booking/links'
import { targetKey } from '../../projects/targets'
import type { BookingRecord, DateRange, Hc } from '../../types'
import type { SapFileSource, SapTarget } from './types'

/**
 * Recognises documents of a period that were imported before (with "Mark
 * as booked in SAP"), per document: an ordinary booking record with exactly
 * the period's dates and
 * - for a file with a document number: that number on the record;
 * - for a record without document number (older imports, typed by hand
 *   without one): the same hours per project / sub-position as the file -
 *   or as all files of the period together (imported together before);
 * - a file without number (pasted text) is never taken for a record that
 *   has a number, even with equal hours: it is a supplement.
 * With "Replace with SAP" such records (and corrections that go with them)
 * are replaced instead of corrected; with "Keep" only the known documents
 * add nothing - a new document next to them is taken over. Doc:
 * docs/features/sap-bookings-import.md ("Imported before").
 */

export interface SapEarlier {
  /** Ids of the records found (what "Replace" replaces). */
  records: string[]
  /** Places (`SapFileSource.index`) of the files imported before. */
  known: Set<number>
}

/** Hours per target key; null when something goes to a project or sub-position not there yet. */
export type SapHours = Map<string, Hc> | null

export function earlierImports(
  records: readonly BookingRecord[],
  range: DateRange,
  sources: readonly SapFileSource[],
  hoursOf: (source: SapFileSource) => SapHours,
  allHours: SapHours
): SapEarlier {
  const candidates = records.filter(
    (r) => !isCorrectionRecord(r) && r.from === range.from && r.to === range.to
  )
  const found = new Set<string>()
  const known = new Set<number>()
  const unnumbered = candidates.filter((r) => documentNos(r.documentNo).length === 0)
  for (const source of sources) {
    const byNumber = source.documentNo
      ? candidates.filter((r) => documentNos(r.documentNo).includes(source.documentNo!))
      : []
    const hours = byNumber.length > 0 ? null : hoursOf(source)
    const matched =
      byNumber.length > 0
        ? byNumber
        : unnumbered.filter((r) => hours !== null && sameHours(recordHours(r), hours))
    if (matched.length === 0) continue
    known.add(source.index)
    for (const r of matched) found.add(r.id)
  }
  if (sources.length > 1 && allHours !== null) {
    const together = unnumbered.filter((r) => sameHours(recordHours(r), allHours))
    if (together.length > 0) {
      for (const s of sources) known.add(s.index)
      for (const r of together) found.add(r.id)
    }
  }
  return { records: candidates.filter((r) => found.has(r.id)).map((r) => r.id), known }
}

/** "123456789, 123456790" -> both numbers. */
function documentNos(text: string | undefined): string[] {
  return (text ?? '')
    .split(/[,;\s]+/)
    .map((n) => n.trim())
    .filter((n) => n !== '')
}

/** Hours per target key of receivers' totals; null when one goes to a project or sub-position not there yet. */
export function targetHours(rows: readonly { target?: SapTarget; hc: Hc }[]): SapHours {
  const map = new Map<string, Hc>()
  for (const { target, hc } of rows) {
    if (!target?.projectId || target.newSubPosition) return null
    const key = targetKey({ projectId: target.projectId, subPositionId: target.subPositionId })
    map.set(key, (map.get(key) ?? 0) + hc)
  }
  return map
}

function recordHours(record: BookingRecord): Map<string, Hc> {
  const map = new Map<string, Hc>()
  for (const item of record.items)
    map.set(targetKey(item), (map.get(targetKey(item)) ?? 0) + item.hc)
  return map
}

function sameHours(a: Map<string, Hc>, b: Map<string, Hc>): boolean {
  const nonZero = (m: Map<string, Hc>) => [...m].filter(([, hc]) => hc !== 0)
  const x = nonZero(a)
  const y = new Map(nonZero(b))
  return x.length > 0 && x.length === y.size && x.every(([key, hc]) => y.get(key) === hc)
}
