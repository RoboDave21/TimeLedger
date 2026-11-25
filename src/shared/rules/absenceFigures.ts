import type { Absence, Hc } from '../types'
import { minutesToHc } from '../util/hc'

/**
 * The owner's view of a day's absences: hours of vacation, sick leave, time
 * off in lieu (flextime), doctor's visits and other paid leave. These are
 * deducted from the schedule to get the day's "Target" (see
 * docs/features/time-rules.md, "Worked, Target, Absence, Overtime").
 */

export interface AbsenceByKind {
  vacation: Hc
  sick: Hc
  /** Flextime day off (full or partial) plus flextime intervals. */
  flextimeOff: Hc
  /** paidAbsence intervals ("Doctor's visit"). */
  doctor: Hc
  /** The `otherPaid` absence type (kept in the data model, no longer offered in the UI). */
  other: Hc
  /** Short-time work ("Kurzarbeit", whole day). Costs flextime like a flextime day off. */
  shortTime: Hc
}

export const NO_ABSENCE: Readonly<AbsenceByKind> = Object.freeze({
  vacation: 0,
  sick: 0,
  flextimeOff: 0,
  doctor: 0,
  other: 0,
  shortTime: 0
})

/** Hours of the day's vacation and sick clock intervals ("12:00-16:15 Vacation"). */
export interface IntervalAbsenceHc {
  vacation: Hc
  sick: Hc
}

/**
 * A whole day of training is not an absence (its hours count as worked), so it
 * is in none of the kinds.
 *
 * @param absence    the day's whole/partial absence, if any
 * @param targetHc   the day's schedule, 0 on public holidays (a full-day absence covers it)
 * @param flextimeMin minutes of flextime intervals (after frame clipping)
 * @param doctorHc   credited hours of paidAbsence intervals
 * @param intervals  hours of vacation / sick intervals (added to that kind)
 */
export function absenceByKind(
  absence: Absence | undefined,
  targetHc: Hc,
  flextimeMin: number,
  doctorHc: Hc,
  intervals: IntervalAbsenceHc = { vacation: 0, sick: 0 }
): AbsenceByKind {
  const covered = absence ? (absence.hc ?? targetHc) : 0
  return {
    vacation: (absence?.type === 'vacation' ? covered : 0) + intervals.vacation,
    sick: (absence?.type === 'sick' ? covered : 0) + intervals.sick,
    flextimeOff: (absence?.type === 'flextime' ? covered : 0) + minutesToHc(flextimeMin),
    doctor: doctorHc,
    other: absence?.type === 'otherPaid' ? covered : 0,
    shortTime: absence?.type === 'shortTime' ? covered : 0
  }
}

export function sumAbsence(a: AbsenceByKind): Hc {
  return a.vacation + a.sick + a.flextimeOff + a.doctor + a.other + a.shortTime
}

/** a + b per kind (new object). */
export function addAbsence(a: AbsenceByKind, b: AbsenceByKind): AbsenceByKind {
  return {
    vacation: a.vacation + b.vacation,
    sick: a.sick + b.sick,
    flextimeOff: a.flextimeOff + b.flextimeOff,
    doctor: a.doctor + b.doctor,
    other: a.other + b.other,
    shortTime: a.shortTime + b.shortTime
  }
}
