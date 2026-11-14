import type { StatementStamping, TimeInterval } from '../../types'
import type { IntervalDiff, Span } from './checkTypes'

/**
 * Stampings of SAP against the app's clock intervals of one day. Same start
 * and end = the same interval (then its kind is compared where the SAP label
 * tells it); overlapping leftovers are the same interval with other times;
 * the rest is missing on one side. Notes are never compared.
 */

const END_OF_DAY = 24 * 60

function overlaps(a: Span, b: Span): boolean {
  if (a.start === b.start) return true
  if (a.end !== null && a.end === b.end) return true
  return a.start < (b.end ?? END_OF_DAY) && b.start < (a.end ?? END_OF_DAY)
}

const span = (x: { start: number; end: number | null }): Span => ({ start: x.start, end: x.end })

export function compareStampings(
  stampings: readonly StatementStamping[],
  intervals: readonly TimeInterval[]
): IntervalDiff[] {
  const diffs: IntervalDiff[] = []
  const sapLeft = [...stampings].sort((a, b) => a.start - b.start)
  const appLeft = [...intervals].sort((a, b) => a.start - b.start)

  for (let i = sapLeft.length - 1; i >= 0; i--) {
    const s = sapLeft[i]!
    const j = appLeft.findIndex((a) => a.start === s.start && a.end === s.end)
    if (j < 0) continue
    const a = appLeft[j]!
    if (s.kind !== null && s.kind !== a.kind)
      diffs.push({ kind: 'intervalKind', range: span(s), sapKind: s.kind, appKind: a.kind })
    sapLeft.splice(i, 1)
    appLeft.splice(j, 1)
  }

  for (const s of [...sapLeft]) {
    const j = appLeft.findIndex((a) => overlaps(s, a))
    if (j < 0) continue
    diffs.push({ kind: 'times', sap: span(s), app: span(appLeft[j]!) })
    sapLeft.splice(sapLeft.indexOf(s), 1)
    appLeft.splice(j, 1)
  }

  for (const s of sapLeft)
    diffs.push({ kind: 'extraInSap', range: span(s), sapKind: s.kind, label: s.label })
  for (const a of appLeft) diffs.push({ kind: 'extraInApp', range: span(a), appKind: a.kind })

  const startOf = (d: IntervalDiff): number =>
    d.kind === 'times' ? Math.min(d.sap.start, d.app.start) : d.range.start
  return diffs.sort((a, b) => startOf(a) - startOf(b))
}
