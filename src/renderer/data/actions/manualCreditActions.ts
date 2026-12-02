import { MANUAL_CREDIT_RULES, withRuleCredit, type RuleMinutes } from '@shared/rules'
import type { IsoDate, ManualCreditAmount, ManualCreditRule } from '@shared/types'
import { updateDay } from './dayActions'

/**
 * Time credited by hand ("Credit anyway", "Other value…", "Undo" in the day
 * panel and the month's list of uncredited time). Each click is one undo
 * step. The stored credit is per rule (`DayEntry.manualCredit`); `takenMin`
 * is what that rule takes from the day right now, so a typed amount equal to
 * it is stored as 'all' (it then follows later clock edits).
 */

function checkAmount(amount: ManualCreditAmount | undefined): void {
  if (amount === undefined || amount === 'all') return
  if (!Number.isInteger(amount) || amount < 0 || amount > 1440)
    throw new Error(`Invalid credited minutes: ${amount}`)
}

/** Sets (or with undefined / 0 takes back) the credit of one rule on one day. */
export function setManualCredit(
  date: IsoDate,
  rule: ManualCreditRule,
  amount: ManualCreditAmount | undefined,
  takenMin: number
): boolean {
  checkAmount(amount)
  const remove = amount === undefined || amount === 0
  return updateDay(
    date,
    (e) => ({ ...e, manualCredit: withRuleCredit(e.manualCredit, rule, amount, takenMin) }),
    remove ? 'manualCreditRemove' : 'manualCredit'
  )
}

/**
 * "Credit" in the list of uncredited time: everything the frame time cut on
 * that day (before its start and after its end). The break stays as it is.
 */
export function creditFrameCut(
  date: IsoDate,
  taken: Pick<RuleMinutes, 'frameStart' | 'frameEnd'>
): boolean {
  return updateDay(
    date,
    (e) => {
      let credit = e.manualCredit
      for (const rule of ['frameStart', 'frameEnd'] as const)
        if (taken[rule] > 0) credit = withRuleCredit(credit, rule, 'all', taken[rule])
      return { ...e, manualCredit: credit }
    },
    'manualCredit'
  )
}

/** Takes back the credit by hand of the given rules (all of them by default). */
export function removeManualCredit(
  date: IsoDate,
  rules: readonly ManualCreditRule[] = MANUAL_CREDIT_RULES
): boolean {
  return updateDay(
    date,
    (e) => {
      let credit = e.manualCredit
      for (const rule of rules) credit = withRuleCredit(credit, rule, undefined, 0)
      return { ...e, manualCredit: credit }
    },
    'manualCreditRemove'
  )
}
