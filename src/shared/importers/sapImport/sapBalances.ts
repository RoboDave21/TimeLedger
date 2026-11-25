import { isValidIsoDate } from '../../calendar/dates'
import type { SapBalancesDoc, SapMonthBalance, StatementPeriod } from '../../types'

/**
 * SAP's monthly balances (`sapBalances.json`): taken from every imported
 * period, merged into the stored ones (a later print wins), and cleaned when
 * loaded (a damaged entry is dropped, never thrown at).
 */

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/

export function balancesOfPeriods(periods: readonly StatementPeriod[]): SapMonthBalance[] {
  return periods.map((p) => ({
    month: p.from.slice(0, 7),
    flexStartHc: p.flexStartHc,
    flexEndHc: p.flexEndHc,
    vacationRemainingHc: p.vacationRemainingHc,
    printed: p.printed ?? null
  }))
}

const same = (a: SapMonthBalance, b: SapMonthBalance): boolean =>
  a.flexStartHc === b.flexStartHc &&
  a.flexEndHc === b.flexEndHc &&
  a.vacationRemainingHc === b.vacationRemainingHc &&
  a.printed === b.printed

/** The stored balances with the new ones; unchanged (same object) when nothing differs. */
export function mergeSapBalances(
  doc: SapBalancesDoc,
  list: readonly SapMonthBalance[]
): SapBalancesDoc {
  let next: SapBalancesDoc | null = null
  for (const b of list) {
    const stored = doc[b.month]
    if (stored && (same(stored, b) || (stored.printed ?? '') > (b.printed ?? ''))) continue
    next = next ?? { ...doc }
    next[b.month] = b
  }
  return next ?? doc
}

function hcOrNull(value: unknown): number | null | undefined {
  if (value === null) return null
  return Number.isInteger(value) ? (value as number) : undefined
}

/** One stored entry, or null when it is damaged. */
function cleanEntry(key: string, raw: unknown): SapMonthBalance | null {
  if (!MONTH.test(key) || typeof raw !== 'object' || raw === null) return null
  const r = raw as Record<string, unknown>
  const flexStartHc = hcOrNull(r.flexStartHc)
  const flexEndHc = hcOrNull(r.flexEndHc)
  const vacationRemainingHc = hcOrNull(r.vacationRemainingHc)
  if (flexStartHc === undefined || flexEndHc === undefined || vacationRemainingHc === undefined)
    return null
  const printed = typeof r.printed === 'string' && isValidIsoDate(r.printed) ? r.printed : null
  return { month: key, flexStartHc, flexEndHc, vacationRemainingHc, printed }
}

/** The usable entries of a stored `sapBalances.json` (anything else gives `{}`). */
export function cleanSapBalances(raw: unknown): SapBalancesDoc {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return {}
  const out: SapBalancesDoc = {}
  for (const [key, value] of Object.entries(raw)) {
    const entry = cleanEntry(key, value)
    if (entry) out[key] = entry
  }
  return out
}
