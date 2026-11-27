import { addDays, endOfMonth, maxDate, minDate } from '../../calendar/dates'
import { entriesInRange, makeDayContext } from '../../rules/context'
import { computeDay } from '../../rules/dayComputation'
import { monthPayout } from '../../rules/flextimePayout'
import type {
  Adjustment,
  AppData,
  FlextimeSettings,
  Hc,
  IsoDate,
  StatementPeriod
} from '../../types'
import { mergedPayouts } from './flexRows'
import {
  monthsBetween,
  near,
  payoutCandidate,
  periodOfMonth,
  RESET_HC,
  sapBalanceAt,
  TOL_HC,
  transferKind
} from './flexSap'
import { payoutRowsFrom } from './payoutRows'
import type { FlexCorrectionPlan, FlexMonthStep, FlextimePlan } from './types'

/**
 * The flextime chain of the imported months. The start moves to the first
 * imported period (balance = its "GLZ-Saldo Vorperiode"). Month by month
 * TimeLedger's balance (imported and existing days, existing corrections,
 * the monthly payouts) is followed; where SAP starts a month differently, a
 * correction with its reason closes the gap: the payout SAP made (as Settings
 * rows, `payoutRows.ts`), a reset to 40 h, a missing month, a recalculation;
 * transfers SAP prints become corrections unless a payout row or an existing
 * correction covers them. At `protectedFrom` (the old start date) one
 * correction meets the old start balance, so every balance from there on
 * stays exactly as it was. A correction already stored on a month's first
 * day counts before that month's gap is measured, so it is never made a
 * second time (nor undone by a "recalculation" next month).
 * See docs/features/sap-old-years-import.md.
 */

interface ChainInput {
  /** Data as before the import (old flextime settings and corrections). */
  old: AppData
  /** Data with the imported days and holidays (the day changes are computed on it). */
  after: AppData
  periods: readonly StatementPeriod[]
  protectedFrom: IsoDate | null
  today: IsoDate
}

function boundaryCorrection(
  date: IsoDate,
  gap: Hc,
  sapStartHc: Hc,
  missing: string[]
): FlexCorrectionPlan {
  if (missing.length > 0) return { date, hc: gap, reason: 'missingMonth', months: missing }
  return { date, hc: gap, reason: near(sapStartHc, RESET_HC) ? 'resetTo40' : 'recalculation' }
}

/** Takes an existing correction of that date and amount out of `pool` (it already holds the transfer). */
function takeExisting(pool: Adjustment[], date: IsoDate, hc: Hc): boolean {
  const i = pool.findIndex((a) => a.date === date && near(a.hc, hc))
  if (i >= 0) pool.splice(i, 1)
  return i >= 0
}

export function planFlextime(input: ChainInput): FlextimePlan | null {
  const { old, after, periods, protectedFrom, today } = input
  const first = periods.find(
    (p) => p.flexStartHc !== null && (protectedFrom === null || p.from < protectedFrom)
  )
  const last = periods[periods.length - 1]
  if (!first || !last) return null
  const startDate = first.from
  const startBalanceHc = first.flexStartHc!
  const end = protectedFrom ?? addDays(last.to, 1) // first date not imported
  const months = monthsBetween(startDate.slice(0, 7), addDays(end, -1).slice(0, 7))
  const payMonths = months.filter((m) => endOfMonth(`${m}-01`) < end)
  const imported = payoutRowsFrom(payMonths.map((m) => payoutCandidate(periods, m, end)))
  const merged = mergedPayouts(old.settings.flextime, imported, end.slice(0, 7))
  const flex: FlextimeSettings = { startDate, startBalanceHc, ...merged }

  const ctx = makeDayContext(after, today)
  const pool = after.adjustments.flextime.filter((a) => a.date >= startDate && a.date < end)
  const corrections: FlexCorrectionPlan[] = []
  const steps: FlexMonthStep[] = []
  let tl = startBalanceHc
  let missing: string[] = []
  const add = (c: FlexCorrectionPlan): void => {
    corrections.push(c)
    tl += c.hc
  }

  months.forEach((month, i) => {
    const from = maxDate(startDate, `${month}-01`)
    const to = minDate(endOfMonth(from), addDays(end, -1))
    const p = periodOfMonth(periods, month)
    const before = corrections.length
    // Corrections stored on the first day (a reset to 40 h typed earlier) are part of the start.
    for (const a of after.adjustments.flextime) if (a.date === from) tl += a.hc
    if (!p) missing.push(month)
    if (i > 0 && p && p.flexStartHc !== null) {
      const gap = p.flexStartHc - tl
      if (Math.abs(gap) > TOL_HC) add(boundaryCorrection(from, gap, p.flexStartHc, missing))
    }
    if (p) missing = []
    const paysOut = endOfMonth(from) < end
    for (const t of p?.transfers ?? []) {
      if (t.from < from || t.from > to) continue
      const kind = transferKind(p!, t)
      if (kind === 'payout' && paysOut) continue // in the payout rows (payoutCandidate)
      if (takeExisting(pool, t.from, t.hc)) continue // already a correction (counted below)
      add({
        date: t.from,
        hc: t.hc,
        reason: kind === 'resetTo40' ? kind : 'transfer',
        text: t.text
      })
    }
    for (const e of entriesInRange(after, from, to)) tl += computeDay(e.date, e, ctx).flexDeltaHc
    for (const a of after.adjustments.flextime) if (a.date > from && a.date <= to) tl += a.hc
    if (!paysOut) return
    const payout = monthPayout(flex, month)
    if (payout && !payout.skipped) tl -= payout.hc
    steps.push({
      month,
      payoutHc: payout?.hc ?? 0,
      skipped: payout?.skipped ?? false,
      corrections: corrections.slice(before),
      sapStartHc: p?.flexStartHc ?? null,
      sapEndHc: p?.flexEndHc ?? null,
      appEndHc: tl
    })
  })

  let sapAtJunctionHc: Hc | null = null
  if (protectedFrom !== null) {
    const startsMonth = protectedFrom.endsWith('-01')
    const p = startsMonth
      ? periodOfMonth(periods, protectedFrom.slice(0, 7))
      : periods.find((x) => x.from < protectedFrom && x.to >= protectedFrom)
    sapAtJunctionHc = p
      ? startsMonth
        ? p.flexStartHc
        : sapBalanceAt(p, addDays(protectedFrom, -1))
      : null
    if (startsMonth && p && p.flexStartHc !== null) {
      const gap = p.flexStartHc - tl
      if (Math.abs(gap) > TOL_HC)
        add(boundaryCorrection(protectedFrom, gap, p.flexStartHc, missing))
    }
    const junction = old.settings.flextime.startBalanceHc - tl
    if (junction !== 0) add({ date: protectedFrom, hc: junction, reason: 'junction' })
  }

  return {
    old: {
      startDate: old.settings.flextime.startDate,
      startBalanceHc: old.settings.flextime.startBalanceHc
    },
    startDate,
    startBalanceHc,
    payouts: flex.payouts,
    payoutSkips: flex.payoutSkips,
    corrections,
    months: steps,
    protectedFrom,
    sapAtJunctionHc
  }
}
