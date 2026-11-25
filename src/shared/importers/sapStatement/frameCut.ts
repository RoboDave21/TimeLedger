import type { DayComputed } from '../../rules/dayComputation'
import type { Hc, IntervalKind, StatementDay } from '../../types'
import { minutesToHc } from '../../util/hc'
import type { CreditReason } from '../../rules/creditReason'
import type { BalancePair, DayCheck } from './checkTypes'

/**
 * Time cut off by the frame time ("Gestrichene Zeit"), SAP against
 * TimeLedger. SAP's "Ist.o.pRZ" is the worked time without the frame cut and
 * without credited absences, so its cut of a day is
 * Ist.o.pRZ - (Ist.Z. - credited absence stampings: doctor's visit, vacation,
 * sick leave - and passive travel time: "o.pRZ" = "ohne passive Reisezeit",
 * SAP credits it like office time but leaves it out of that column).
 * TimeLedger's is the day's uncredited time (`uncreditedMin`). A day with a
 * taken-over value counts as settled and is left out on both sides, as in the
 * uncredited-time list. SAP rounds its two figures separately, so a day may
 * be 0,01 h off; the period allows 0,01 h per day with a cut.
 */

const TOLERANCE_HC = 1

/** Stampings that SAP credits but does not count in "Ist.o.pRZ". */
const CREDITED_AWAY: ReadonlySet<IntervalKind> = new Set([
  'paidAbsence',
  'vacation',
  'sick',
  'passiveTravel'
])

/** SAP's cut of a day, or null when the day has no "Ist.o.pRZ" / "Ist.Z." value. */
export function sapFrameCutHc(sap: StatementDay): Hc | null {
  if (sap.workedUncutHc === null || sap.creditedHc === null) return null
  let absenceMin = 0
  for (const s of sap.stampings) {
    if (s.kind !== null && CREDITED_AWAY.has(s.kind) && s.end !== null && s.end > s.start)
      absenceMin += s.end - s.start
  }
  const cut = sap.workedUncutHc - (sap.creditedHc - minutesToHc(absenceMin))
  return Math.max(0, cut)
}

/** The cut of one checked day on both sides; null on a settled day (taken-over value). */
export function dayFrameCut(sap: StatementDay | null, day: DayComputed): DayCheck['frameCut'] {
  if (day.isOverridden) return null
  return { appHc: minutesToHc(day.uncreditedMin), sapHc: sap ? sapFrameCutHc(sap) : null }
}

/**
 * The reason of a credited gap when no rule variant explains it: SAP's cut
 * differs and accounts for the gap in the right direction (SAP cuts more and
 * credits less, or the other way round).
 */
export function frameCutReason(cut: DayCheck['frameCut'], creditedGap: Hc): CreditReason | null {
  if (!cut || cut.sapHc === null) return null
  const cutGap = cut.sapHc - cut.appHc
  if (Math.abs(cutGap) <= TOLERANCE_HC || Math.sign(cutGap) !== -Math.sign(creditedGap)) return null
  return { kind: 'frameCut', sapHc: cut.sapHc, rulesHc: cut.appHc }
}

/**
 * The period's cut on both sides. SAP is null when no checked day has an
 * "Ist.o.pRZ" value (a statement without that column).
 */
export function periodFrameCut(days: readonly DayCheck[]): BalancePair {
  let appHc = 0
  let sapHc = 0
  let sapKnown = false
  let daysWithCut = 0
  for (const d of days) {
    if (!d.frameCut) continue
    appHc += d.frameCut.appHc
    if (d.frameCut.sapHc !== null) {
      sapKnown = true
      sapHc += d.frameCut.sapHc
    }
    if (d.frameCut.appHc > 0 || (d.frameCut.sapHc ?? 0) > 0) daysWithCut++
  }
  if (!sapKnown) return { appHc, sapHc: null, differs: false }
  const tolerance = Math.max(TOLERANCE_HC, daysWithCut * TOLERANCE_HC)
  return { appHc, sapHc, differs: Math.abs(sapHc - appHc) > tolerance }
}
