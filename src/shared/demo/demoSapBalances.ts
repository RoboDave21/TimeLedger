import { addDays, addMonths, endOfMonth, startOfMonth } from '../calendar/dates'
import { flextimeBalance } from '../rules/flextime'
import { vacationRemainingAt } from '../rules/vacation'
import type { AppData, IsoDate, SapBalancesDoc } from '../types'
import { demoSapPeriod } from './demoSapStatement'

/**
 * Fictitious SAP monthly balances for the browser preview, so "Check >
 * Flextime and vacation" has something to show without an import: every
 * month from the demo's flextime start to last month, agreeing with the
 * demo data, except
 * - one month without statement (three months before last month), and
 * - last month, whose figures are those of the demo time statement
 *   (`demoSapStatement`, with its deliberate differences: flextime differs,
 *   SAP's remaining vacation is 8,50 h higher).
 * Fictitious data only.
 */

/** The month without statement: this many months before last month. */
const MISSING_BEFORE_LAST = 3

export function demoSapBalances(data: AppData, today: IsoDate): SapBalancesDoc {
  const last = addMonths(startOfMonth(today), -1)
  const missing = addMonths(last, -MISSING_BEFORE_LAST).slice(0, 7)
  const out: SapBalancesDoc = {}
  for (
    let from = startOfMonth(data.settings.flextime.startDate);
    from <= last;
    from = addMonths(from, 1)
  ) {
    const month = from.slice(0, 7)
    if (month === missing) continue
    const to = endOfMonth(from)
    const printed = addDays(to, 5)
    if (from === last) {
      const p = demoSapPeriod(data, from, to, today)
      out[month] = {
        month,
        flexStartHc: p.flexStartHc,
        flexEndHc: p.flexEndHc,
        vacationRemainingHc: p.vacationRemainingHc,
        printed
      }
      continue
    }
    out[month] = {
      month,
      flexStartHc: flextimeBalance(data, addDays(from, -1), today),
      flexEndHc: flextimeBalance(data, to, today),
      vacationRemainingHc: vacationRemainingAt(data, to, today),
      printed
    }
  }
  return out
}
