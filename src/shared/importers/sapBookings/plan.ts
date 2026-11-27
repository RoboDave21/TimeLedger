import { eachDay } from '../../calendar/dates'
import { targetKey } from '../../projects/targets'
import { getDayEntry, weekAllocationsInRange } from '../../rules/context'
import type { AppData, Hc, IsoDate } from '../../types'
import { matchReceivers, type SapMatching } from './match'
import { lineKey, receiverKey } from './receivers'
import { monthEdges, type SapMonthEdge } from './edges'
import { groupFiles, markOverlaps, type SapFileGroup } from './groups'
import { isValidPeriod, periodRange, periodSegments } from './period'
import { earlierImports } from './reimport'
import { segmentWeights, spreadHc } from './spread'
import type {
  SapBookingsFileInput,
  SapBookingsInput,
  SapBookingsPlan,
  SapExistingRow,
  SapFilePlan,
  SapNotEntered,
  SapSpreadRow
} from './types'

/**
 * What taking over SAP bookings files would do, against the current data -
 * the preview and the take-over use the same plan. Per file: the receivers'
 * totals (corrections netted), spread over the period's week parts by worked
 * hours (exact to the hundredth per row), the hours already on projects in
 * the period and what stays or goes, and the sums per week part. Files of
 * the same period add up (groups.ts): one plan per period. A week reaching
 * over a month's first or last day keeps those days; the month covers the
 * rest (edges.ts). Doc: docs/features/sap-bookings-import.md.
 */
export function planSapBookings(
  data: AppData,
  input: SapBookingsInput,
  today: IsoDate
): SapBookingsPlan {
  const groups = groupFiles(input.files)
  const members = groups.map((g) => g.indices.map((i) => input.files[i]))
  const nets = members.map((list) => netByReceiver(data, list))
  const seen = members.flatMap((list, i) => {
    const f = list[0]
    const periodEnd = f.period && isValidPeriod(f.period) ? periodRange(f.period).to : ''
    return [...nets[i].values()]
      .filter((n) => n.hc > 0)
      .map((n) => ({ key: n.key, code: n.code, periodEnd }))
  })
  const matching = matchReceivers(data, seen, input.unknown)
  const edges = monthEdges(
    members.map((list) => ({ file: list[0].parsed.file, period: list[0].period }))
  )
  const files = groups.map((g, i) =>
    planFile(data, g, members[i], nets[i], matching, edges[i], today)
  )
  markOverlaps(files)
  return {
    files,
    changes: matching.changes,
    ready:
      files.length > 0 &&
      files.every((f) => f.period !== null && !f.overlapsWith) &&
      files.some((f) => f.importedHc > 0 || f.removedHc > 0),
    importedHc: files.reduce((s, f) => s + f.importedHc, 0)
  }
}

interface Net {
  key: string
  code: string
  hc: Hc
}

/** Per line key (`lineKey`): the sum of its lines in all files; the spelling of its last line. */
function netByReceiver(data: AppData, files: readonly SapBookingsFileInput[]): Map<string, Net> {
  const out = new Map<string, Net>()
  for (const line of files.flatMap((f) => f.parsed.lines)) {
    const key = lineKey(data.projects.projects, line.code, line.text)
    const before = out.get(key)
    out.set(key, { key, code: line.code, hc: (before?.hc ?? 0) + line.hc })
  }
  return out
}

function planFile(
  data: AppData,
  group: SapFileGroup,
  members: readonly SapBookingsFileInput[],
  nets: Map<string, Net>,
  matching: SapMatching,
  edge: SapMonthEdge | null,
  today: IsoDate
): SapFilePlan {
  const file = members[0]
  const period = file.period && isValidPeriod(file.period) ? file.period : null
  const range = edge?.range ?? (period ? periodRange(period) : null)
  const segments = edge?.segments ?? (period ? periodSegments(period) : [])
  const { istHc, weights, basis } = segmentWeights(data, segments, today)

  const notEntered: SapNotEntered[] = []
  const unknownHc = new Map<string, Hc>()
  const rows: SapSpreadRow[] = []
  let skippedHc = 0
  for (const [key, net] of nets) {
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
  const keep = file.mode === 'keep'
  const earlier = range ? earlierImports(data.bookings.records, range, group.sources, rows) : []
  // Imported before and kept: nothing is added, so nothing counts twice.
  const skipped = keep && earlier.length > 0
  const onProjectsHc = segments.map(
    (_, i) =>
      (skipped ? 0 : rows.reduce((s, r) => s + r.perSegmentHc[i], 0)) +
      (keep ? existing.reduce((s, r) => s + r.perSegmentHc[i], 0) : 0)
  )
  return {
    file: file.parsed.file,
    sources: group.sources,
    period,
    mode: file.mode,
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
    importedHc: period && !skipped ? rows.reduce((s, r) => s + r.totalHc, 0) : 0,
    earlierImports: earlier,
    skipped,
    unknown: matching.unknown
      .filter((u) => unknownHc.has(u.key))
      .map((u) => ({ ...u, hc: unknownHc.get(u.key)! })),
    skippedHc,
    notEntered,
    correctionLines: members.reduce(
      (sum, f) => sum + f.parsed.lines.filter((l) => l.hc < 0).length,
      0
    ),
    ...(edge ? { edgeWeeks: edge.weeks } : {})
  }
}

/**
 * Hours on projects in the period, per target and week part: day hours of
 * every day in the range, and the week-level hours of the parts starting in
 * it. For a month these are exactly its days and its week parts (the other
 * month's part of a split week is not touched); for a week its seven days
 * and its one or two parts.
 */
export function existingRows(
  data: AppData,
  range: { from: IsoDate; to: IsoDate },
  segments: readonly { dates: IsoDate[]; range: { from: IsoDate } }[]
): SapExistingRow[] {
  const per = new Map<string, Hc[]>()
  const add = (key: string, index: number, hc: Hc) => {
    if (hc === 0 || index < 0) return
    let list = per.get(key)
    if (!list) per.set(key, (list = segments.map(() => 0)))
    list[index] += hc
  }
  for (const date of eachDay(range)) {
    const index = segments.findIndex((s) => s.dates.includes(date))
    for (const a of getDayEntry(data, date)?.allocations ?? []) add(targetKey(a), index, a.hc)
  }
  for (const { date, allocations } of weekAllocationsInRange(data, range.from, range.to)) {
    const index = segments.findIndex((s) => s.range.from === date)
    for (const a of allocations) add(targetKey(a), index, a.hc)
  }
  return [...per.entries()]
    .map(([key, perSegmentHc]) => ({
      key,
      perSegmentHc,
      totalHc: perSegmentHc.reduce((s, v) => s + v, 0)
    }))
    .filter((r) => r.totalHc !== 0)
}
