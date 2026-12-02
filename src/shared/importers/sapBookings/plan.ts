import type { AppData, IsoDate } from '../../types'
import { documentIssues } from './documents'
import { monthEdges } from './edges'
import { groupFiles, isCounted, markOverlaps, type SapFileGroup } from './groups'
import { matchReceivers, type SapMatching } from './match'
import { netByReceiver, planPeriod } from './planPeriod'
import { isValidPeriod, periodRange } from './period'
import { earlierImports, targetHours, type SapEarlier } from './reimport'
import { periodMonth } from './spellings'
import type {
  SapBookingsFileInput,
  SapBookingsInput,
  SapBookingsPlan,
  SapFileSource
} from './types'

/**
 * What taking over SAP bookings files would do, against the current data -
 * the preview and the take-over use the same plan. Files repeating an
 * earlier file's document number are a copy (counted once) or a conflict
 * (documents.ts). Files of the same period add up (groups.ts): one plan per
 * period (planPeriod.ts). A week reaching over a month's first or last day -
 * in this import or booked before - keeps those days; the month covers the
 * rest (edges.ts). Documents imported before are recognised per document
 * (reimport.ts): "Keep" leaves only those out. A period whose files have no
 * readable booking line does nothing. Doc: docs/features/sap-bookings-import.md.
 */
export function planSapBookings(
  data: AppData,
  input: SapBookingsInput,
  today: IsoDate
): SapBookingsPlan {
  const documents = documentIssues(input.files)
  const groups = groupFiles(input.files, documents)
  const firstOf = (g: SapFileGroup) => input.files[g.indices[0]]
  const noLines = groups.map((g) =>
    g.indices.every((i) => input.files[i].parsed.lines.length === 0)
  )
  const idle = groups.map((g, i) => noLines[i] || !g.sources.some(isCounted))
  const edges = monthEdges(
    groups.map((g, i) => ({
      file: firstOf(g).parsed.file,
      period: idle[i] ? null : firstOf(g).period
    })),
    data.bookings.records
  )
  const ranges = groups.map((g, i) => {
    const period = firstOf(g).period
    return edges[i]?.range ?? (period && isValidPeriod(period) ? periodRange(period) : null)
  })

  // Which documents were imported before needs the targets (for files without number) ...
  const counted = groups.map((g) => g.sources.filter(isCounted))
  let matching = matchAll(data, input, groups, counted, counted)
  const earlier = groups.map((_, i) => findEarlier(data, input, ranges[i], counted[i], matching))
  // ... and "Keep" leaves those out: the receivers of the rest only.
  const keep = groups.map((g) => firstOf(g).mode === 'keep')
  const taken = counted.map((list, i) =>
    keep[i] ? list.filter((s) => !earlier[i].known.has(s.index)) : list
  )
  if (taken.some((list, i) => list.length !== counted[i].length))
    matching = matchAll(data, input, groups, taken, counted)

  const files = groups.map((g, i) => {
    const sources = g.sources.map((s) =>
      keep[i] && earlier[i].known.has(s.index) ? { ...s, known: true } : s
    )
    const members = taken[i].map((s) => input.files[s.index])
    return planPeriod(data, {
      first: firstOf(g),
      sources,
      members,
      nets: netByReceiver(data, members),
      matching,
      edge: edges[i],
      range: ranges[i],
      earlier: earlier[i],
      noBookingLines: noLines[i],
      idle: idle[i],
      today
    })
  })
  markOverlaps(files)
  return {
    files,
    changes: matching.changes,
    documents,
    ready:
      files.length > 0 &&
      documents.every((d) => d.kind !== 'conflict') &&
      files.every((f) => f.idle || (f.period !== null && !f.overlapsWith)) &&
      files.some((f) => f.importedHc > 0 || f.removedHc > 0),
    learnable:
      matching.changes.spellings.length > 0 && files.every((f) => f.idle || f.period !== null),
    importedHc: files.reduce((s, f) => s + f.importedHc, 0)
  }
}

/**
 * The matching of every receiver with hours in the files that count
 * (`sources`); the spellings are learned from `learnFrom` (all files that
 * count, also documents imported before that "Keep" leaves out).
 */
function matchAll(
  data: AppData,
  input: SapBookingsInput,
  groups: readonly SapFileGroup[],
  sources: readonly (readonly SapFileSource[])[],
  learnFrom: readonly (readonly SapFileSource[])[]
): SapMatching {
  const seenIn = (lists: readonly (readonly SapFileSource[])[]) =>
    groups.flatMap((g, i) => {
      const period = input.files[g.indices[0]].period
      const valid = period !== null && isValidPeriod(period)
      const periodEnd = valid ? periodRange(period).to : ''
      const month = valid ? periodMonth(period) : ''
      const members = lists[i].map((s) => input.files[s.index])
      return [...netByReceiver(data, members).values()]
        .filter((n) => n.hc > 0)
        .map((n) => ({ key: n.key, code: n.code, periodEnd, month }))
    })
  return matchReceivers(data, seenIn(sources), input.unknown, seenIn(learnFrom))
}

/** The documents of a period imported before (none without a range). */
function findEarlier(
  data: AppData,
  input: SapBookingsInput,
  range: { from: IsoDate; to: IsoDate } | null,
  sources: readonly SapFileSource[],
  matching: SapMatching
): SapEarlier {
  if (!range) return { records: [], known: new Set() }
  const hoursOf = (members: readonly SapBookingsFileInput[]) =>
    targetHours(
      [...netByReceiver(data, members).values()]
        .filter((n) => n.hc > 0)
        .map((n) => ({ target: matching.targets.get(n.key), hc: n.hc }))
    )
  return earlierImports(
    data.bookings.records,
    range,
    sources,
    (s) => hoursOf([input.files[s.index]]),
    hoursOf(sources.map((s) => input.files[s.index]))
  )
}
