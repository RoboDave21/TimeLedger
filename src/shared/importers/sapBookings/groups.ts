import type { SapDocumentIssue } from './documents'
import { isValidPeriod, periodKey, rangesOverlap } from './period'
import type { SapBookingsFileInput, SapFilePlan, SapFileSource } from './types'

/**
 * Files of one import that belong together: several files booked for the
 * same period (two SAP documents for one week) add up - their lines are
 * planned as one period. Files without a period stay alone. Different
 * periods that share days (a month and a week in it) are refused
 * (`markOverlaps`) - except a week at a month's edge, which keeps its days
 * (the month's range is already without them, edges.ts). A file repeating
 * an earlier file's document number (`documentIssues`) is marked as its copy
 * or conflict and adds nothing. Doc: docs/features/sap-bookings-import.md.
 */

export interface SapFileGroup {
  /** Places of the files in the input, in input order. */
  indices: number[]
  sources: SapFileSource[]
}

/** Groups by period (first appearance decides the order); a file without a valid period is its own group. */
export function groupFiles(
  files: readonly SapBookingsFileInput[],
  issues: readonly SapDocumentIssue[] = []
): SapFileGroup[] {
  const groups: SapFileGroup[] = []
  const byKey = new Map<string, SapFileGroup>()
  files.forEach((f, index) => {
    const issue = issues.find((i) => i.index === index)
    const source: SapFileSource = {
      index,
      file: f.parsed.file,
      ...(f.parsed.documentNo ? { documentNo: f.parsed.documentNo } : {}),
      ...(issue?.kind === 'copy' ? { copyOf: issue.other } : {}),
      ...(issue?.kind === 'conflict' ? { conflictWith: issue.other } : {})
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

/**
 * Periods that share days: the later one names the earlier (nothing can be
 * taken over). An idle period (nothing read, `idle`) overlaps nothing.
 */
export function markOverlaps(files: SapFilePlan[]): void {
  files.forEach((f, i) => {
    if (!f.range || f.idle) return
    const other = files
      .slice(0, i)
      .find((g) => g.range && !g.idle && rangesOverlap(g.range, f.range!))
    if (other) f.overlapsWith = other.file
  })
}

/** A file whose lines count: no copy, no conflict. */
export function isCounted(source: SapFileSource): boolean {
  return !source.copyOf && !source.conflictWith
}

/**
 * The document numbers of a period's files that are taken over (no copy,
 * no conflict, not kept as imported before), in order, each once
 * ("123456789, 123456790") - what the booking record names.
 */
export function documentNosText(sources: readonly SapFileSource[]): string | undefined {
  const taken = sources.filter((s) => isCounted(s) && !s.known)
  const numbers = [...new Set(taken.flatMap((s) => (s.documentNo ? [s.documentNo] : [])))]
  return numbers.length > 0 ? numbers.join(', ') : undefined
}
