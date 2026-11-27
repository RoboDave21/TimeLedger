import { endOfMonth, isValidIsoDate } from '../../calendar/dates'
import type { SapBalancesDoc, SapMonthBalance, StatementPeriod } from '../../types'
import { knownVacationHc, pickBalance } from '../sapStatement/reprints'

/**
 * SAP's monthly balances (`sapBalances.json`): taken from every imported
 * period, merged into the stored ones (a later print wins, but a balance it
 * lacks - a late reprint's remaining vacation - comes from the other print),
 * and cleaned when loaded (a damaged entry is dropped, never thrown at; a late
 * reprint's "Resturlaub 0,00" stored before 2026-11-27 becomes unknown).
 */

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/

export function balancesOfPeriods(periods: readonly StatementPeriod[]): SapMonthBalance[] {
  return periods.map((p) => ({
    month: p.from.slice(0, 7),
    flexStartHc: p.flexStartHc,
    flexEndHc: p.flexEndHc,
    vacationRemainingHc: p.vacationRemainingHc,
    printed: p.printed ?? null,
    ...(p.vacationPrinted ? { vacationPrinted: p.vacationPrinted } : {})
  }))
}

const same = (a: SapMonthBalance, b: SapMonthBalance): boolean =>
  a.flexStartHc === b.flexStartHc &&
  a.flexEndHc === b.flexEndHc &&
  a.vacationRemainingHc === b.vacationRemainingHc &&
  a.printed === b.printed &&
  a.vacationPrinted === b.vacationPrinted

/** Two entries of a month: the later print's balances, each one it lacks from the other. */
function mergeOne(stored: SapMonthBalance, b: SapMonthBalance): SapMonthBalance {
  const [newer, older] = (b.printed ?? '') >= (stored.printed ?? '') ? [b, stored] : [stored, b]
  const vacation = pickBalance(newer.vacationRemainingHc, older.vacationRemainingHc)
  const vacationPrinted =
    vacation === newer.vacationRemainingHc
      ? newer.vacationPrinted
      : (older.vacationPrinted ?? older.printed ?? undefined)
  return {
    month: newer.month,
    flexStartHc: pickBalance(newer.flexStartHc, older.flexStartHc),
    flexEndHc: pickBalance(newer.flexEndHc, older.flexEndHc),
    vacationRemainingHc: vacation,
    printed: newer.printed,
    ...(vacationPrinted && vacationPrinted !== newer.printed ? { vacationPrinted } : {})
  }
}

/** The stored balances with the new ones; unchanged (same object) when nothing differs. */
export function mergeSapBalances(
  doc: SapBalancesDoc,
  list: readonly SapMonthBalance[]
): SapBalancesDoc {
  let next: SapBalancesDoc | null = null
  for (const b of list) {
    const stored = doc[b.month]
    const merged = stored ? mergeOne(stored, b) : b
    if (stored && same(stored, merged)) continue
    next = next ?? { ...doc }
    next[b.month] = merged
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
  const vacationPrinted =
    typeof r.vacationPrinted === 'string' && isValidIsoDate(r.vacationPrinted)
      ? r.vacationPrinted
      : undefined
  const monthEnd = endOfMonth(`${key}-01`)
  return {
    month: key,
    flexStartHc,
    flexEndHc,
    vacationRemainingHc: knownVacationHc(vacationRemainingHc, monthEnd, vacationPrinted ?? printed),
    printed,
    ...(vacationPrinted ? { vacationPrinted } : {})
  }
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
