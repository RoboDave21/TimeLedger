import { addMonths, endOfMonth } from '../../calendar/dates'
import type { Hc, IsoDate, StatementPeriod } from '../../types'

/**
 * Late reprints of old months. SAP reprints the days and the flextime
 * balances of an old month correctly, but not its remaining vacation: a print
 * made long after the month shows "Resturlaub 0,00" where the print of back
 * then had the real value. Such a 0,00 counts as unknown (null), never as 0.
 * When a month is in several prints, a balance one print lacks comes from
 * another one. See docs/features/sap-statement-check.md ("Late reprints").
 */

/**
 * A print later than this many months after the period's last month end is
 * a late reprint. A normal print is made a few days after the month end, a
 * reprint for a correction within weeks; SAP's yearly reprints of old years
 * come years later. Six months keeps every real print and every reprint apart.
 */
export const LATE_REPRINT_MONTHS = 6

/** The print was made more than `LATE_REPRINT_MONTHS` after the end of the month of `periodEnd`. */
export function isLateReprint(periodEnd: IsoDate, printed: IsoDate | null | undefined): boolean {
  if (!printed) return false
  return printed > addMonths(endOfMonth(periodEnd), LATE_REPRINT_MONTHS)
}

/** A remaining vacation as SAP's print of `periodEnd` shows it: 0,00 in a late reprint = unknown. */
export function knownVacationHc(
  hc: Hc | null,
  periodEnd: IsoDate,
  printed: IsoDate | null | undefined
): Hc | null {
  return hc === 0 && isLateReprint(periodEnd, printed) ? null : hc
}

/** After reading: a late reprint's "Resturlaub 0,00" becomes unknown and is marked. */
export function markLateReprint(p: StatementPeriod): void {
  if (knownVacationHc(p.vacationRemainingHc, p.to, p.printed) !== null) return
  if (p.vacationRemainingHc === null) return
  p.vacationRemainingHc = null
  p.vacationNotReprinted = true
}

/**
 * One balance of a month from two prints: the newer one's, unless it has
 * none. A 0,00 in the newer print is a real balance and wins - only a late
 * reprint's remaining vacation 0,00 is unknown, and that is null already
 * (`markLateReprint`).
 */
export function pickBalance(newer: Hc | null, older: Hc | null): Hc | null {
  return newer ?? older
}

/**
 * The kept print of a month with the balances the other prints of the same
 * month have where it lacks them (`pickBalance`, newest first). A remaining
 * vacation from another print names that print (`vacationPrinted`).
 */
export function withBalancesOfOtherPrints(
  keep: StatementPeriod,
  others: readonly StatementPeriod[]
): StatementPeriod {
  if (others.length === 0) return keep
  const byPrint = [...others].sort((a, b) => ((a.printed ?? '') > (b.printed ?? '') ? -1 : 1))
  let next = keep
  for (const o of byPrint) {
    const vacation = pickBalance(next.vacationRemainingHc, o.vacationRemainingHc)
    const fromOther = vacation !== next.vacationRemainingHc
    next = {
      ...next,
      flexStartHc: pickBalance(next.flexStartHc, o.flexStartHc),
      flexEndHc: pickBalance(next.flexEndHc, o.flexEndHc),
      vacationRemainingHc: vacation,
      ...(fromOther && o.printed ? { vacationPrinted: o.printed } : {})
    }
  }
  return next
}
