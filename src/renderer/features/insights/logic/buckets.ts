/**
 * Groups the week segments of the counted range into chart buckets: ISO
 * weeks (a week that spans two months joins its two segments again) or
 * calendar months. Each bucket is a `combineSegments` of its segments, so
 * its Worked / Target / Overtime / rest follow exactly the same rules as the
 * page's totals and the Timesheet's month panel.
 */
import {
  combineSegments,
  type BucketKind,
  type PeriodSummary,
  type SegmentSummary
} from '@shared/stats'
import type { DateRange, Hc, IsoDate } from '@shared/types'

export interface InsightsBucket {
  /** "2026-W46" or "2026-11" */
  key: string
  kind: BucketKind
  /** Calendar year and month (month buckets), ISO year and week (week buckets). */
  year: number
  /** 1..12 for months, the ISO week number for weeks. */
  index: number
  /** The bucket's days inside the counted range. */
  range: DateRange
  summary: PeriodSummary
  /** Flextime balance at the end of the bucket's last day. */
  flextimeEndHc: Hc
}

function keyOf(s: SegmentSummary, kind: BucketKind): { key: string; year: number; index: number } {
  if (kind === 'week') {
    const { isoYear, isoWeek } = s.segment
    return { key: `${isoYear}-W${String(isoWeek).padStart(2, '0')}`, year: isoYear, index: isoWeek }
  }
  const from = s.segment.range.from
  return { key: from.slice(0, 7), year: Number(from.slice(0, 4)), index: Number(from.slice(5, 7)) }
}

/**
 * @param segments  the counted range's segment summaries, in order
 * @param balanceAt flextime balance at the end of a date
 */
export function groupBuckets(
  segments: readonly SegmentSummary[],
  kind: BucketKind,
  balanceAt: (date: IsoDate) => Hc
): InsightsBucket[] {
  const groups: { id: ReturnType<typeof keyOf>; list: SegmentSummary[] }[] = []
  for (const s of segments) {
    const id = keyOf(s, kind)
    const last = groups[groups.length - 1]
    if (last && last.id.key === id.key) last.list.push(s)
    else groups.push({ id, list: [s] })
  }
  return groups.map(({ id, list }) => {
    const range = { from: list[0].segment.range.from, to: list[list.length - 1].segment.range.to }
    return {
      ...id,
      kind,
      range,
      summary: combineSegments(list),
      flextimeEndHc: balanceAt(range.to)
    }
  })
}

/** Hours of one project in each bucket (0 where it has none). */
export function projectSeries(
  buckets: readonly InsightsBucket[],
  projectId: string
): { bucket: InsightsBucket; hc: Hc }[] {
  return buckets.map((bucket) => ({
    bucket,
    hc: bucket.summary.byProject.find((p) => p.projectId === projectId)?.totalHc ?? 0
  }))
}
