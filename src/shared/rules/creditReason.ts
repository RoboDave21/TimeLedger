import type { ClockMinutes, DayEntry, Hc, IsoDate, Minutes, TimeRules } from '../types'
import type { DayContext } from './context'
import { computeDay, type DayComputed } from './dayComputation'

/**
 * Why SAP credited a day differently from TimeLedger's rules - a guess by
 * matching figures. The day is credited again with one rule changed at a
 * time; the first variant under which TimeLedger credits exactly SAP's value
 * names the reason, in this order:
 *   core time (SAP's core-time violation of that day = the gap),
 *   after the frame end (no end cut), before the frame start (no start cut),
 *   break deduction (no break rule; the full missing break without the 6 h
 *   limit; every gap counted as a break),
 *   after the frame end (a later or - on a day stamped beyond or near the
 *   end - earlier frame end), the same before the frame start,
 *   break deduction once more (no gap counted as a break), else unknown.
 * Used by the SAP history analysis, the SAP check and the days that keep a
 * value taken from the SAP time statement. See docs/features/time-rules.md
 * ("Days with SAP's value").
 */

export const REASON_TOLERANCE_HC = 1
/** How far a frame edge is moved outwards (SAP cut less) when looking for SAP's edge. */
const OUTWARD_MAX_MIN = 240
/** How far inwards (SAP cut more). */
const INWARD_MAX_MIN = 120
/** A day counts as stamped near an edge up to this many minutes inside it. */
const NEAR_EDGE_MIN = 30

export type CreditReason =
  /** SAP cut a different amount at that frame edge (`edge` = the rule's time). */
  | {
      kind: 'frameEnd' | 'frameStart'
      edge: ClockMinutes
      sapCutMin: Minutes
      rulesCutMin: Minutes
    }
  /** SAP deducted another break. */
  | { kind: 'break'; sapMin: Minutes; rulesMin: Minutes }
  /** SAP deducted its core-time violation of that day. */
  | { kind: 'coreTime'; hc: Hc }
  /**
   * Only from a statement (SAP check): no rule variant fits, but SAP's own
   * column "Ist.o.pRZ" shows it cut another amount outside the frame time
   * (which edge is not known).
   */
  | { kind: 'frameCut'; sapHc: Hc; rulesHc: Hc }
  | { kind: 'unknown' }

export interface CreditReasonInput {
  date: IsoDate
  /**
   * The day as stored (a taken-over value and time credited by hand are
   * ignored: the rules are what is varied).
   */
  entry: DayEntry
  ctx: DayContext
  /** What SAP credited: worked + credited absences, like `creditedOf`. */
  sapHc: Hc
  /** SAP's core-time violation of that day (0 = none or not known). */
  coreViolationHc: Hc
}

/** Worked + credited absences: the figure SAP's "Ist.Z." is compared with. */
export const creditedOf = (d: DayComputed): Hc => d.ruleWorkedHc + d.absenceCreditHc

/** The day credited with (some) other rules, never with a taken-over value or a credit by hand. */
export function creditedWith(input: CreditReasonInput, rules?: Partial<TimeRules>): DayComputed {
  const { ctx, entry, date } = input
  const settings = rules
    ? { ...ctx.settings, timeRules: { ...ctx.settings.timeRules, ...rules } }
    : ctx.settings
  const { workedOverrideHc: _value, manualCredit: _byHand, ...plain } = entry
  return computeDay(date, plain, { ...ctx, settings })
}

/** Minutes cut at one edge: pieces before the frame start, or the rest (after the end). */
function cutAt(day: DayComputed, edge: 'frameStart' | 'frameEnd', frameStart: number | null) {
  let min = 0
  for (const p of day.frameCutPieces) {
    const before = frameStart !== null && p.start < frameStart
    if (before === (edge === 'frameStart')) min += p.end - p.start
  }
  return min
}

/** Was the day stamped beyond that edge of the frame, or up to NEAR_EDGE_MIN before it? */
function stampedNear(entry: DayEntry, edge: 'frameStart' | 'frameEnd', at: number): boolean {
  const closed = entry.intervals.filter((s) => s.end !== null)
  if (closed.length === 0) return false
  if (edge === 'frameEnd') return Math.max(...closed.map((s) => s.end!)) >= at - NEAR_EDGE_MIN
  return Math.min(...closed.map((s) => s.start)) <= at + NEAR_EDGE_MIN
}

/**
 * An edge position with which TimeLedger matches SAP, or null. Moving it
 * inwards (SAP cut more) counts only on a day stamped beyond that edge or
 * close to it, and only up to INWARD_MAX_MIN - otherwise any day SAP credits
 * less would look like a frame cut. Credited time never falls when the frame
 * grows, so the edge is found by halving the range.
 */
function matchingEdge(input: CreditReasonInput, edge: 'frameStart' | 'frameEnd'): number | null {
  const base = input.ctx.settings.timeRules[edge]
  if (base === null) return null
  const inwardMax = stampedNear(input.entry, edge, base) ? INWARD_MAX_MIN : 0
  // Positions as "growth" g: g > 0 = outwards, g < 0 = inwards; credited rises with g.
  const at = (g: number): number => (edge === 'frameEnd' ? base + g : base - g)
  const lo0 = Math.max(-inwardMax, edge === 'frameEnd' ? -base : base - 1440)
  const hi0 = Math.min(OUTWARD_MAX_MIN, edge === 'frameEnd' ? 1440 - base : base)
  const hc = (g: number): Hc => creditedOf(creditedWith(input, { [edge]: at(g) }))
  const target = input.sapHc
  let lo = lo0
  let hi = hi0
  if (hc(hi) < target - REASON_TOLERANCE_HC) return null
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2)
    if (hc(mid) >= target - REASON_TOLERANCE_HC) hi = mid
    else lo = mid + 1
  }
  if (lo === 0 || Math.abs(hc(lo) - target) > REASON_TOLERANCE_HC) return null
  // Within the tolerance, the next minute may hit SAP's value exactly.
  const next = lo + 1
  if (next <= hi0 && next !== 0 && Math.abs(hc(next) - target) < Math.abs(hc(lo) - target))
    return at(next)
  return at(lo)
}

function edgeReason(
  input: CreditReasonInput,
  rulesDay: DayComputed,
  edge: 'frameStart' | 'frameEnd',
  variant: Partial<TimeRules>
): CreditReason {
  const rules = input.ctx.settings.timeRules
  const sapDay = creditedWith(input, variant)
  const sapStart = variant.frameStart !== undefined ? variant.frameStart : rules.frameStart
  return {
    kind: edge,
    edge: rules[edge]!,
    sapCutMin: cutAt(sapDay, edge, sapStart),
    rulesCutMin: cutAt(rulesDay, edge, rules.frameStart)
  }
}

const BREAK_VARIANTS: Partial<TimeRules>[] = [
  { minBreakByWeekday: [0, 0, 0, 0, 0, 0, 0] },
  { breakAppliesAfter: 0 },
  { breakWindowStart: 0, breakWindowEnd: 1440 }
]
/** Tried last: no gap counts as a break (a short break ignored, the whole minimum deducted). */
const NO_BREAK_COUNTED: Partial<TimeRules> = { breakWindowStart: 0, breakWindowEnd: 0 }

/** The reason of a day whose credited time differs from SAP's (more than the tolerance). */
export function findCreditReason(input: CreditReasonInput): CreditReason {
  const rulesDay = creditedWith(input)
  const appHc = creditedOf(rulesDay)
  const { sapHc, coreViolationHc } = input
  const gap = sapHc - appHc
  const matches = (rules: Partial<TimeRules>): DayComputed | null => {
    const d = creditedWith(input, rules)
    const hc = creditedOf(d)
    return hc !== appHc && Math.abs(hc - sapHc) <= REASON_TOLERANCE_HC ? d : null
  }
  if (coreViolationHc > 0 && Math.abs(gap + coreViolationHc) <= REASON_TOLERANCE_HC)
    return { kind: 'coreTime', hc: coreViolationHc }
  if (matches({ frameEnd: null }))
    return edgeReason(input, rulesDay, 'frameEnd', { frameEnd: null })
  if (matches({ frameStart: null }))
    return edgeReason(input, rulesDay, 'frameStart', { frameStart: null })
  for (const variant of BREAK_VARIANTS) {
    const d = matches(variant)
    if (d) return { kind: 'break', sapMin: d.breakDeductMin, rulesMin: rulesDay.breakDeductMin }
  }
  for (const edge of ['frameEnd', 'frameStart'] as const) {
    const at = matchingEdge(input, edge)
    if (at !== null) return edgeReason(input, rulesDay, edge, { [edge]: at })
  }
  const ignored = matches(NO_BREAK_COUNTED)
  if (ignored)
    return { kind: 'break', sapMin: ignored.breakDeductMin, rulesMin: rulesDay.breakDeductMin }
  return { kind: 'unknown' }
}
