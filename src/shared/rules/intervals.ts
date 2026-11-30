import type {
  ClockMinutes,
  ClockRange,
  IntervalKind,
  Minutes,
  TimeInterval,
  TimeRules
} from '../types'
import { outsideFrame, rangesMinutes } from './clockRanges'

/**
 * Turns the clock intervals of one day into minutes the way the time system
 * (GFOS) does it: frame clipping, break detection and break deduction.
 * See docs/features/time-rules.md (rules 1-5).
 */

export type IntervalIssue = 'openInterval' | 'overlap' | 'invalidInterval'

export interface IntervalAnalysis {
  /** Credited-kind minutes after frame clipping. */
  grossMin: Minutes
  /** Credited-kind minutes cut off by the frame (= the length of frameCutPieces). */
  frameCutMin: Minutes
  /** The cut pieces themselves, one or two per credited interval, sorted by start. */
  frameCutPieces: ClockRange[]
  breakTakenMin: Minutes
  breakDeductMin: Minutes
  /** Minutes of paidAbsence intervals (doctor's visits) after frame clipping; part of grossMin. */
  paidAbsenceMin: Minutes
  /** Minutes of flextime intervals (time off in lieu) after frame clipping; never credited. */
  flextimeMin: Minutes
  /** Full minutes of vacation intervals (not frame-clipped, not worked time). */
  vacationMin: Minutes
  /** Full minutes of sick intervals (not frame-clipped, not worked time). */
  sickMin: Minutes
  /** Number of closed, valid intervals (any kind). */
  validCount: number
  homeOffice: boolean
  /**
   * every work interval is home office (and there is at least one): a day
   * worked entirely from home. Display only (Insights); no hours depend on it.
   */
  homeOfficeOnly: boolean
  /** any businessTrip or passiveTravel interval (a day on a business trip) */
  businessTrip: boolean
  /** any training interval */
  training: boolean
  issues: IntervalIssue[]
}

/**
 * Kinds that are work: credited, clipped to the frame, assignable to projects.
 * Business trip, passive travel time and training count exactly like office.
 */
const WORK_KINDS: ReadonlySet<IntervalKind> = new Set([
  'office',
  'homeoffice',
  'businessTrip',
  'passiveTravel',
  'training'
])

const CREDITED_KINDS: ReadonlySet<IntervalKind> = new Set([...WORK_KINDS, 'paidAbsence'])

/** Office, home office, business trip, passive travel time, training. */
export function isWorkKind(kind: IntervalKind): boolean {
  return WORK_KINDS.has(kind)
}

export function isCreditedKind(kind: IntervalKind): boolean {
  return CREDITED_KINDS.has(kind)
}

/** Every work interval is home office, and there is at least one. */
function onlyHomeOffice(intervals: TimeInterval[]): boolean {
  const work = intervals.filter((iv) => isWorkKind(iv.kind))
  return work.length > 0 && work.every((iv) => iv.kind === 'homeoffice')
}

/** Length of the overlap of [a1, a2] and [b1, b2]. */
function overlapLength(a1: number, a2: number, b1: number, b2: number): number {
  return Math.max(0, Math.min(a2, b2) - Math.max(a1, b1))
}

interface ClosedInterval {
  start: ClockMinutes
  end: ClockMinutes
  kind: IntervalKind
}

export function analyzeIntervals(
  intervals: TimeInterval[],
  rules: TimeRules,
  minBreak: Minutes
): IntervalAnalysis {
  const issues = new Set<IntervalIssue>()
  const valid: ClosedInterval[] = []
  for (const iv of intervals) {
    if (iv.end === null) issues.add('openInterval')
    else if (iv.end <= iv.start) issues.add('invalidInterval')
    else valid.push({ start: iv.start, end: iv.end, kind: iv.kind })
  }
  valid.sort((a, b) => a.start - b.start || a.end - b.end)

  // Rule 3: clip credited intervals to the frame; what is cut off is kept as pieces.
  const frameStart = rules.frameStart ?? Number.NEGATIVE_INFINITY
  const frameEnd = rules.frameEnd ?? Number.POSITIVE_INFINITY
  let grossMin = 0
  let paidAbsenceMin = 0
  let flextimeMin = 0
  let vacationMin = 0
  let sickMin = 0
  const frameCutPieces: ClockRange[] = []
  for (const iv of valid) {
    const clipped = overlapLength(iv.start, iv.end, frameStart, frameEnd)
    if (iv.kind === 'flextime') flextimeMin += clipped
    // Vacation / sick count in full, like a partial absence of that many hours.
    if (iv.kind === 'vacation') vacationMin += iv.end - iv.start
    if (iv.kind === 'sick') sickMin += iv.end - iv.start
    if (!isCreditedKind(iv.kind)) continue
    grossMin += clipped
    if (iv.kind === 'paidAbsence') paidAbsenceMin += clipped
    frameCutPieces.push(...outsideFrame(iv.start, iv.end, rules.frameStart, rules.frameEnd))
  }
  frameCutPieces.sort((a, b) => a.start - b.start || a.end - b.end)

  // Rule 4: gaps between consecutive intervals inside the break window.
  // Overlaps are flagged; the gap is measured from the latest end seen so far.
  let breakTakenMin = 0
  let latestEnd: number | null = null
  for (const iv of valid) {
    if (latestEnd !== null) {
      if (iv.start < latestEnd) issues.add('overlap')
      else
        breakTakenMin += overlapLength(
          latestEnd,
          iv.start,
          rules.breakWindowStart,
          rules.breakWindowEnd
        )
    }
    latestEnd = latestEnd === null ? iv.end : Math.max(latestEnd, iv.end)
  }

  // Rule 5: deduct the missing break, but only from time beyond breakAppliesAfter.
  const missing = Math.max(0, minBreak - breakTakenMin)
  const breakDeductMin = Math.min(missing, Math.max(0, grossMin - rules.breakAppliesAfter))

  return {
    grossMin,
    frameCutMin: rangesMinutes(frameCutPieces),
    frameCutPieces,
    breakTakenMin,
    breakDeductMin,
    paidAbsenceMin,
    flextimeMin,
    vacationMin,
    sickMin,
    validCount: valid.length,
    homeOffice: intervals.some((iv) => iv.kind === 'homeoffice'),
    homeOfficeOnly: onlyHomeOffice(intervals),
    businessTrip: intervals.some((iv) => iv.kind === 'businessTrip' || iv.kind === 'passiveTravel'),
    training: intervals.some((iv) => iv.kind === 'training'),
    issues: [...issues]
  }
}
