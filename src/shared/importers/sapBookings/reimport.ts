import { isCorrectionRecord } from '../../booking/links'
import { targetKey } from '../../projects/targets'
import type { BookingRecord, DateRange, Hc } from '../../types'
import type { SapFileSource, SapSpreadRow } from './types'

/**
 * Recognises a period that was imported before (with "Mark as booked in
 * SAP"): an ordinary booking record with exactly the period's dates and
 * - when both have document numbers - one of the same document numbers,
 * - else the same hours per project / sub-position.
 * With "Replace with SAP" such a record (and corrections that go with it)
 * is replaced instead of corrected; with "Keep" the period is skipped, so
 * nothing counts twice. Doc: docs/features/sap-bookings-import.md
 * ("Imported before").
 */
export function earlierImports(
  records: readonly BookingRecord[],
  range: DateRange,
  sources: readonly SapFileSource[],
  rows: readonly SapSpreadRow[]
): string[] {
  const numbers = new Set(sources.flatMap((s) => (s.documentNo ? [s.documentNo] : [])))
  const hours = rowHours(rows)
  return records
    .filter((r) => {
      if (isCorrectionRecord(r) || r.from !== range.from || r.to !== range.to) return false
      const own = documentNos(r.documentNo)
      if (numbers.size > 0 && own.length > 0) return own.some((n) => numbers.has(n))
      return hours !== null && sameHours(recordHours(r), hours)
    })
    .map((r) => r.id)
}

/** "123456789, 123456790" -> both numbers. */
function documentNos(text: string | undefined): string[] {
  return (text ?? '')
    .split(/[,;\s]+/)
    .map((n) => n.trim())
    .filter((n) => n !== '')
}

/** Hours per target key of the SAP rows; null when a row goes to a project or sub-position not there yet. */
function rowHours(rows: readonly SapSpreadRow[]): Map<string, Hc> | null {
  const map = new Map<string, Hc>()
  for (const { target, totalHc } of rows) {
    if (!target.projectId || target.newSubPosition) return null
    const key = targetKey({ projectId: target.projectId, subPositionId: target.subPositionId })
    map.set(key, (map.get(key) ?? 0) + totalHc)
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
