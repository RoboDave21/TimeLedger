import { isValidPeriod, periodKey, rangesOverlap } from './period'
import type { SapBookingsFileInput, SapFilePlan, SapFileSource } from './types'

/**
 * Files of one import that belong together: several files booked for the
 * same period (two SAP documents for one week) add up - their lines are
 * planned as one period. Files without a period stay alone. Different
 * periods that share days (a month and a week in it) are refused
 * (`markOverlaps`) - except a week at a month's edge, which keeps its days
 * (the month's range is already without them, edges.ts). Doc: docs/features/sap-bookings-import.md.
 */

export interface SapFileGroup {
  /** Places of the files in the input, in input order. */
  indices: number[]
  sources: SapFileSource[]
}

/** Groups by period (first appearance decides the order); a file without a valid period is its own group. */
export function groupFiles(files: readonly SapBookingsFileInput[]): SapFileGroup[] {
  const groups: SapFileGroup[] = []
  const byKey = new Map<string, SapFileGroup>()
  files.forEach((f, index) => {
    const source: SapFileSource = {
      index,
      file: f.parsed.file,
      ...(f.parsed.documentNo ? { documentNo: f.parsed.documentNo } : {})
    }
    const key = f.period && isValidPeriod(f.period) ? periodKey(f.period) : null
    const known = key ? byKey.get(key) : undefined
    if (known) {
      known.indices.push(index)
      known.sources.push(source)
      return
    }
    const group = { indices: [index], sources: [source] }
    groups.push(group)
    if (key) byKey.set(key, group)
  })
  return groups
}

/** Periods that share days: the later one names the earlier (nothing can be taken over). */
export function markOverlaps(files: SapFilePlan[]): void {
  files.forEach((f, i) => {
    if (!f.range) return
    const other = files.slice(0, i).find((g) => g.range && rangesOverlap(g.range, f.range!))
    if (other) f.overlapsWith = other.file
  })
}

/** The document numbers of a period's files, in order, each once ("123456789, 123456790"). */
export function documentNosText(sources: readonly SapFileSource[]): string | undefined {
  const numbers = [...new Set(sources.flatMap((s) => (s.documentNo ? [s.documentNo] : [])))]
  return numbers.length > 0 ? numbers.join(', ') : undefined
}
