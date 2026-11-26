/**
 * The booking history: records newest period first (imported old years in
 * calendar order, not in the order they were marked) with their line count and total,
 * and the parts of a record's timestamp for display.
 */
import { isCorrectionRecord } from '@shared/booking'
import type { BookingRecord, ClockMinutes, Hc, IsoDate } from '@shared/types'

export interface HistoryEntry {
  record: BookingRecord
  lineCount: number
  totalHc: Hc
  /** Written by "Accept the current values" (only negative hours). */
  correction: boolean
}

/** Newer first: by the period's end, then its start, then when it was marked. */
function newerFirst(a: BookingRecord, b: BookingRecord): number {
  for (const key of ['to', 'from', 'createdAt'] as const) {
    if (a[key] !== b[key]) return a[key] < b[key] ? 1 : -1
  }
  return 0
}

export function historyEntries(records: readonly BookingRecord[]): HistoryEntry[] {
  return [...records].sort(newerFirst).map((record) => ({
    record,
    lineCount: record.lines.length,
    totalHc: record.lines.reduce((s, l) => s + l.hc, 0),
    correction: isCorrectionRecord(record)
  }))
}

const pad = (n: number): string => String(n).padStart(2, '0')

/** Local timestamp "2026-11-13T16:05:00" (no time zone; read back as local time). */
export function localTimestamp(now: Date): string {
  const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
  return `${date}T${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`
}

/**
 * Date and clock time of a stored timestamp. Local timestamps are read as
 * they are; those with a time zone ("Z", "+01:00") are converted to local time.
 */
export function timestampParts(iso: string): { date: IsoDate; time: ClockMinutes } | null {
  if (/(Z|[+-]\d\d:\d\d)$/.test(iso)) {
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return null
    return { date: localTimestamp(d).slice(0, 10), time: d.getHours() * 60 + d.getMinutes() }
  }
  const m = /^(\d{4}-\d{2}-\d{2})(?:T(\d{2}):(\d{2}))?/.exec(iso)
  if (!m) return null
  return { date: m[1]!, time: Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0) }
}
