import type { AbsenceType } from '../../types'
import type { DayFix, DayKindName } from './checkTypes'
import type { DayInput } from './compareDay'

/**
 * "Take absence from SAP": SAP shows a whole-day absence (a day without
 * stampings whose label says what it was) and TimeLedger has none or another
 * one. Typical for data that starts from the stamping system, which only
 * knows clock times: vacation, sick and flextime days arrive empty.
 */

/** Which TimeLedger absence a whole-day SAP label becomes ("other" = any unknown label). */
export const SAP_ABSENCE_TYPE: Partial<Record<DayKindName, AbsenceType>> = {
  vacation: 'vacation',
  sick: 'sick',
  flextime: 'flextime',
  other: 'otherPaid'
}

/** Same rounding tolerance as the comparison (0,01 h). */
const TOLERANCE_HC = 1

/**
 * The fix, or null when it does not fit: SAP has stampings or no known
 * whole-day kind, the day is a public holiday in TimeLedger, TimeLedger has
 * clock times (nothing is overwritten silently: the row asks to open the day),
 * or TimeLedger already has that whole-day absence. An unknown SAP label
 * ("Dienstreise") becomes "other paid absence" only when SAP credits exactly
 * its target (a paid absence) and TimeLedger has no absence at all.
 */
export function absenceFix(input: DayInput): DayFix | null {
  const { sap, entry, day } = input
  if (!sap?.wholeDay || sap.stampings.length > 0) return null
  const type = SAP_ABSENCE_TYPE[sap.wholeDay]
  if (!type || day.holiday !== undefined) return null
  if ((entry?.intervals.length ?? 0) > 0) return null
  const absence = entry?.absence
  const wholeDay = absence !== undefined && absence.hc === undefined
  if (wholeDay && absence.type === type) return null
  if (sap.wholeDay === 'other') {
    const { creditedHc, targetHc } = sap
    if (absence || creditedHc === null || targetHc === null || targetHc <= 0) return null
    if (Math.abs(creditedHc - targetHc) > TOLERANCE_HC) return null
  }
  return { kind: 'takeAbsence', type }
}
