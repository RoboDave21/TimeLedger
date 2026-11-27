import { addMonths } from '../calendar/dates'
import type { Hc, SapBalancesDoc } from '../types'
import {
  CHAIN_TOLERANCE_HC,
  type ChainCause,
  type FlexChainMonth,
  type FlexChainYear
} from './chainTypes'

/**
 * SAP's side of the flextime chain: which SAP figure a TimeLedger month end
 * is compared with, the difference, the months it arose in, and the sums per
 * calendar year.
 */

const near = (a: Hc, b: Hc): boolean => Math.abs(a - b) <= CHAIN_TOLERANCE_HC

/** SAP's month end, or both of SAP's figures when they disagree and nothing known explains it. */
export interface SapMonthEndReading {
  endHc: Hc | null
  unclear?: { printedHc: Hc; nextStartHc: Hc }
}

/**
 * SAP's month end comparable to TimeLedger's (which is after the monthly
 * payout). SAP prints "GLZ-Saldo akt. Periode" before a payout it does not
 * print, and the next statement's "GLZ-Saldo Vorperiode" after it (and after
 * a reset at the month change, which TimeLedger books on the next month's
 * first day). When SAP has both figures:
 * - they agree: that value;
 * - the next start is the printed end less TimeLedger's payout of the month:
 *   the next start (SAP paid out the same);
 * - the printed end less the payout plus TimeLedger's corrections on the next
 *   month's first day (`nextFirstHc`, e.g. a reset) is the next start: the
 *   printed end less the payout (the correction belongs to the next month);
 * - else nothing known explains the step: both figures are kept and the
 *   month is unclear - no value is picked to agree with TimeLedger.
 * With only one figure (the latest month has no next start): the printed end
 * or the printed end less TimeLedger's payout, whichever is closer to
 * TimeLedger's end plus the difference carried from the month before
 * (`carriedHc`, SAP - TimeLedger).
 */
export function readSapMonthEnd(
  m: FlexChainMonth,
  sap: SapBalancesDoc,
  carriedHc: Hc = 0,
  nextFirstHc: Hc = 0
): SapMonthEndReading {
  const nextStart = sap[addMonths(`${m.month}-01`, 1).slice(0, 7)]?.flexStartHc ?? null
  const printed = m.sap?.flexEndHc ?? null
  if (m.sap === null) return { endHc: null }
  if (nextStart !== null && printed !== null) {
    if (near(nextStart, printed)) return { endHc: printed }
    const afterPayout = printed - m.payoutHc
    if (m.payoutHc > 0 && near(afterPayout, nextStart)) return { endHc: nextStart }
    if (nextFirstHc !== 0 && near(afterPayout + nextFirstHc, nextStart))
      return { endHc: afterPayout }
    return { endHc: null, unclear: { printedHc: printed, nextStartHc: nextStart } }
  }
  return { endHc: sapMonthEnd(m, sap, carriedHc) }
}

/**
 * The closest of SAP's candidate month ends to TimeLedger's end plus the
 * carried difference: the next month's start, the printed end, and the
 * printed end less TimeLedger's payout when SAP's next start is not simply
 * the printed end. Used where SAP has only one of the figures
 * (`readSapMonthEnd` decides when it has both).
 */
export function sapMonthEnd(m: FlexChainMonth, sap: SapBalancesDoc, carriedHc: Hc = 0): Hc | null {
  const nextStart = sap[addMonths(`${m.month}-01`, 1).slice(0, 7)]?.flexStartHc ?? null
  const printed = m.sap?.flexEndHc ?? null
  const candidates: Hc[] = []
  if (nextStart !== null) candidates.push(nextStart)
  if (printed !== null) {
    candidates.push(printed)
    const stepped = nextStart === null || !near(nextStart, printed)
    if (m.payoutHc > 0 && stepped) candidates.push(printed - m.payoutHc)
  }
  if (m.sap === null || candidates.length === 0) return null
  const target = m.endHc + carriedHc
  return candidates.reduce((best, c) => (Math.abs(c - target) < Math.abs(best - target) ? c : best))
}

/**
 * Fills SAP's month end, the difference and the step against the last
 * compared month. An unclear month (`readSapMonthEnd`) keeps both of SAP's
 * figures (`sapUnclear`) and is not compared.
 */
export function compareMonths(months: FlexChainMonth[], sap: SapBalancesDoc): FlexChainMonth[] {
  let before: Hc = 0
  return months.map((m, i) => {
    const firstOfNext = addMonths(`${m.month}-01`, 1)
    const next = months[i + 1]
    const nextFirstHc = next
      ? [...next.resets, ...next.others]
          .filter((a) => a.date === firstOfNext)
          .reduce((s, a) => s + a.hc, 0)
      : 0
    const reading = readSapMonthEnd(m, sap, before, nextFirstHc)
    if (reading.unclear) return { ...m, sapUnclear: reading.unclear }
    const sapEndHc = reading.endHc
    if (sapEndHc === null) return m
    const raw = sapEndHc - m.endHc
    const diffHc = near(raw, 0) ? 0 : raw
    const stepHc = near(diffHc, before) ? 0 : diffHc - before
    before = diffHc
    return { ...m, sapEndHc, diffHc, stepHc }
  })
}

/** The months in which a difference to SAP arose or changed, oldest first. */
export function chainCauses(months: readonly FlexChainMonth[]): ChainCause[] {
  return months.filter((m) => m.stepHc !== 0).map((m) => ({ month: m.month, stepHc: m.stepHc }))
}

/** Calendar years of the chain with the sums of their months. */
export function groupYears(months: readonly FlexChainMonth[]): FlexChainYear[] {
  const byYear = new Map<number, FlexChainMonth[]>()
  for (const m of months) {
    const year = Number(m.month.slice(0, 4))
    byYear.set(year, [...(byYear.get(year) ?? []), m])
  }
  return [...byYear].map(([year, list]) => {
    const sum = (pick: (m: FlexChainMonth) => Hc): Hc => list.reduce((s, m) => s + pick(m), 0)
    const compared = list.filter((m) => m.sapEndHc !== null)
    return {
      year,
      months: list,
      startHc: list[0]!.startHc,
      daysHc: sum((m) => m.daysHc),
      payoutHc: sum((m) => m.payoutHc),
      resetHc: sum((m) => m.resetHc),
      otherHc: sum((m) => m.otherHc),
      endHc: list.at(-1)!.endHc,
      last: compared.at(-1) ?? null,
      differingMonths: compared.filter((m) => m.diffHc !== 0).length,
      unclearMonths: list.filter((m) => m.sapUnclear).length
    }
  })
}
