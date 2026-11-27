import { addDays } from '../../calendar/dates'
import type { Hc, MonthDay, StatementPeriod } from '../../types'

/**
 * When SAP's vacation year starts, read from SAP's own figures: the
 * remaining vacation ("Resturlaub") only goes up when the new entitlement is
 * granted, so the month whose month end shows a clear rise over the month
 * before - most often over the years - is where the vacation year starts
 * (1st of that month). A rise counts when it is more than half the yearly
 * entitlement (10 h when none is set). null when the statements show no such
 * rise (too few months, unknown values). The import only suggests it; the
 * user's setting stays until they confirm (docs/features/sap-old-years-import.md).
 */
export function suggestedYearStart(
  periods: readonly StatementPeriod[],
  entitlementHc: Hc
): MonthDay | null {
  const threshold = entitlementHc > 0 ? entitlementHc / 2 : 1000
  const rises = new Map<number, { count: number; hc: Hc }>()
  const sorted = [...periods].sort((a, b) => (a.from < b.from ? -1 : 1))
  sorted.forEach((p, i) => {
    const before = sorted[i - 1]
    if (!before || addDays(before.to, 1) !== p.from || !p.from.endsWith('-01')) return
    if (p.vacationRemainingHc === null || before.vacationRemainingHc === null) return
    const rise = p.vacationRemainingHc - before.vacationRemainingHc
    if (rise <= threshold) return
    const month = Number(p.from.slice(5, 7))
    const known = rises.get(month) ?? { count: 0, hc: 0 }
    rises.set(month, { count: known.count + 1, hc: known.hc + rise })
  })
  const best = [...rises].sort(([, a], [, b]) => b.count - a.count || b.hc - a.hc)[0]
  return best ? { month: best[0], day: 1 } : null
}

export const sameMonthDay = (a: MonthDay, b: MonthDay): boolean =>
  a.month === b.month && a.day === b.day
