import type { WeekSegment } from '../../calendar/monthSegments'
import type { AppData, DateRange, Hc, IsoDate } from '../../types'
import type { SapMonthEdge } from './edges'
import { existingRows } from './existingHours'
import type { SapMatching } from './match'
import { isValidPeriod, periodSegments } from './period'
import { lineKey, receiverKey } from './receivers'
import type { SapEarlier } from './reimport'
import { segmentWeights, spreadHc } from './spread'
import type {
  SapBookingsFileInput,
  SapFilePlan,
  SapFileSource,
  SapNotEntered,
  SapSpreadRow
} from './types'

/**
 * The plan of one period (planSapBookings): the receivers' totals of the
 * files that count (corrections netted), spread over the period's week
 * parts by worked hours (exact to the hundredth per row), the hours already
 * on projects in the period and what stays or goes, and the sums per week
 * part. An idle period (no readable booking line, or only copies of other
 * files) neither adds nor removes anything. Doc: docs/features/sap-bookings-import.md.
 */

export interface Net {
  key: string
  code: string
  hc: Hc
}

/** Per line key (`lineKey`): the sum of its lines in all files; the spelling of its last line. */
export function netByReceiver(
  data: AppData,
  files: readonly SapBookingsFileInput[]
): Map<string, Net> {
  const out = new Map<string, Net>()
  for (const line of files.flatMap((f) => f.parsed.lines)) {
    const key = lineKey(data.projects.projects, line.code, line.text)
    const before = out.get(key)
    out.set(key, { key, code: line.code, hc: (before?.hc ?? 0) + line.hc })
  }
  return out
}

export interface SapPeriodInput {
  /** The period's first file (its period and mode are the group's). */
  first: SapBookingsFileInput
  /** All files of the period (copies and known documents marked). */
  sources: SapFileSource[]
  /** The files whose lines are taken over. */
  members: readonly SapBookingsFileInput[]
  nets: Map<string, Net>
  matching: SapMatching
  edge: SapMonthEdge | null
  range: DateRange | null
  earlier: SapEarlier
  /** None of the period's files has a readable booking line. */
  noBookingLines: boolean
  /** No booking lines, or only copies of other files: nothing is added or removed. */
  idle: boolean
  today: IsoDate
}

export function planPeriod(data: AppData, p: SapPeriodInput): SapFilePlan {
  const { first, matching, range, idle } = p
  const period = first.period && isValidPeriod(first.period) ? first.period : null
  const segments: WeekSegment[] = p.edge?.segments ?? (period ? periodSegments(period) : [])
  const { istHc, weights, basis } = segmentWeights(data, segments, p.today)

  const notEntered: SapNotEntered[] = []
  const unknownHc = new Map<string, Hc>()
  const rows: SapSpreadRow[] = []
  let skippedHc = 0
  for (const [key, net] of p.nets) {
    if (net.hc <= 0) {
      notEntered.push({ receiver: net.code, hc: net.hc })
      continue
    }
    const unknown = matching.unknown.find((u) => u.receivers.some((r) => receiverKey(r) === key))
    if (unknown) unknownHc.set(unknown.key, (unknownHc.get(unknown.key) ?? 0) + net.hc)
    const target = matching.targets.get(key)
    if (!target) {
      skippedHc += net.hc
      continue
    }
    const perSegmentHc = segments.length > 0 ? spreadHc(net.hc, weights) : []
    rows.push({ target, perSegmentHc, totalHc: net.hc })
  }

  const existing = range ? existingRows(data, range, segments) : []
  const existingHc = existing.reduce((s, r) => s + r.totalHc, 0)
  const keep = first.mode === 'keep' || idle
  // Every document imported before and kept: nothing is added, so nothing counts twice.
  const skipped = first.mode === 'keep' && p.members.length === 0 && p.earlier.known.size > 0
  const onProjectsHc = segments.map(
    (_, i) =>
      rows.reduce((s, r) => s + r.perSegmentHc[i], 0) +
      (keep ? existing.reduce((s, r) => s + r.perSegmentHc[i], 0) : 0)
  )
  return {
    file: first.parsed.file,
    sources: p.sources,
    period,
    mode: first.mode,
    range,
    segments,
    rows,
    existing,
    existingHc,
    removedHc: keep ? 0 : existingHc,
    istHc,
    basis,
    onProjectsHc,
    overHc: onProjectsHc.map((hc, i) => Math.max(0, hc - istHc[i])),
    importedHc: period && !idle ? rows.reduce((s, r) => s + r.totalHc, 0) : 0,
    earlierImports: p.earlier.records,
    skipped,
    noBookingLines: p.noBookingLines,
    idle,
    unknown: matching.unknown
      .filter((u) => unknownHc.has(u.key))
      .map((u) => ({ ...u, hc: unknownHc.get(u.key)! })),
    skippedHc,
    notEntered,
    correctionLines: p.members.reduce(
      (sum, f) => sum + f.parsed.lines.filter((l) => l.hc < 0).length,
      0
    ),
    ...(p.edge ? { edgeWeeks: p.edge.weeks } : {})
  }
}
