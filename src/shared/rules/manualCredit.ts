import type {
  ClockMinutes,
  ClockRange,
  ManualCredit,
  ManualCreditAmount,
  ManualCreditRule,
  Minutes
} from '../types'

/**
 * Time credited by hand ("Credited by you", "Von dir angerechnet"): minutes a
 * time rule took from a day that the owner credits anyway - work before the
 * frame start, after the frame end, or the break deduction. Stored per rule
 * on the day (`DayEntry.manualCredit`); here what each rule took, what is
 * credited of it (never more), and how a click changes the stored credit.
 * See docs/features/time-rules.md ("Credited by you").
 */

export const MANUAL_CREDIT_RULES: readonly ManualCreditRule[] = ['frameStart', 'frameEnd', 'break']

/** Minutes per rule. */
export type RuleMinutes = Record<ManualCreditRule, Minutes>

export const NO_RULE_MINUTES: RuleMinutes = { frameStart: 0, frameEnd: 0, break: 0 }

/**
 * What each rule took from the day: the cut pieces before the frame start,
 * the rest of the cut pieces (after the frame end), the break deduction.
 */
export function ruleTaken(
  frameCutPieces: readonly ClockRange[],
  frameStart: ClockMinutes | null,
  breakDeductMin: Minutes
): RuleMinutes {
  let before = 0
  let after = 0
  for (const p of frameCutPieces) {
    if (frameStart !== null && p.start < frameStart) before += p.end - p.start
    else after += p.end - p.start
  }
  return { frameStart: before, frameEnd: after, break: breakDeductMin }
}

/** Minutes one stored amount credits of what the rule took (0 .. taken). */
export function creditedOfAmount(amount: ManualCreditAmount | undefined, taken: Minutes): Minutes {
  if (amount === undefined || taken <= 0) return 0
  if (amount === 'all') return taken
  return Math.max(0, Math.min(taken, Math.floor(amount)))
}

/** Minutes credited by hand per rule, each capped at what that rule took. */
export function appliedCredit(credit: ManualCredit | undefined, taken: RuleMinutes): RuleMinutes {
  if (!credit) return NO_RULE_MINUTES
  return {
    frameStart: creditedOfAmount(credit.frameStart, taken.frameStart),
    frameEnd: creditedOfAmount(credit.frameEnd, taken.frameEnd),
    break: creditedOfAmount(credit.break, taken.break)
  }
}

export function sumRuleMinutes(m: RuleMinutes): Minutes {
  return m.frameStart + m.frameEnd + m.break
}

/**
 * The stored credit after setting one rule's amount: `undefined` or 0 takes
 * the rule's credit back; a number at or above what the rule takes becomes
 * 'all' (the same as "Credit anyway"). Returns undefined when nothing is
 * credited any more (the field is then left out of the day).
 */
export function withRuleCredit(
  credit: ManualCredit | undefined,
  rule: ManualCreditRule,
  amount: ManualCreditAmount | undefined,
  taken: Minutes
): ManualCredit | undefined {
  const next: ManualCredit = { ...credit }
  if (amount === undefined || amount === 0) delete next[rule]
  else next[rule] = amount !== 'all' && amount < taken ? Math.floor(amount) : 'all'
  return MANUAL_CREDIT_RULES.some((r) => next[r] !== undefined) ? next : undefined
}

/** A valid stored amount: 'all' or a whole number of minutes above 0. */
export function isCreditAmount(v: unknown): v is ManualCreditAmount {
  return v === 'all' || (typeof v === 'number' && Number.isInteger(v) && v > 0 && v <= 1440)
}
