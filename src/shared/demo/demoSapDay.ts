import type { DayComputed } from '../rules/dayComputation'
import type { DayEntry, IntervalKind, IsoDate, StatementDay } from '../types'
import { minutesToHc } from '../util/hc'

/**
 * One day of the fictitious demo SAP time statement, written from the demo
 * data as SAP would print it (stampings with their labels, target, credited
 * time, "Ist.o.pRZ", flextime change). See demoSapStatement.ts.
 */

const WEEKDAY_DE = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']
export const LABEL: Record<Exclude<IntervalKind, 'office'>, string> = {
  homeoffice: 'Homeoffice',
  paidAbsence: 'Arztbesuch',
  flextime: 'Zeitausgle',
  vacation: 'Urlaub',
  sick: 'Krank'
}
const ABSENCE_LABEL = {
  vacation: 'Urlaub',
  sick: 'Krank',
  flextime: 'Zeitausgle',
  otherPaid: 'Sonderurl'
}

export function statementDay(
  date: IsoDate,
  entry: DayEntry | undefined,
  day: DayComputed
): StatementDay | null {
  const base = { date, lineNo: 0, targetHc: day.scheduleHc, workedUncutHc: null }
  const closed = (entry?.intervals ?? []).filter((iv) => iv.end !== null && iv.end > iv.start)
  if (day.holiday && closed.length === 0) {
    if (day.scheduleHc === 0) return null
    const label = `${day.holiday.key === 'nationalDay' ? 'Nat.' : 'Feie'}MA nicht anwesend`
    return {
      ...base,
      stampings: [],
      dayLabel: label,
      wholeDay: 'holiday',
      creditedHc: day.scheduleHc,
      flexHc: 0
    }
  }
  if (!day.hasTimeData) return null
  const credited = day.workedHc + day.absenceCreditHc
  if (closed.length === 0 && entry?.absence) {
    const wholeDay = entry.absence.type === 'otherPaid' ? 'other' : entry.absence.type
    const dayLabel = ABSENCE_LABEL[entry.absence.type]
    return {
      ...base,
      stampings: [],
      dayLabel,
      wholeDay,
      creditedHc: credited,
      flexHc: day.flexDeltaHc
    }
  }
  const stampings = closed.map((iv, i) => ({
    start: iv.start,
    end: iv.end,
    kind: iv.kind,
    label: iv.kind === 'office' ? (i === 0 ? (WEEKDAY_DE[day.weekday] ?? '') : '') : LABEL[iv.kind]
  }))
  return {
    ...base,
    stampings,
    creditedHc: credited,
    workedUncutHc: uncutOf(day, entry),
    flexHc: day.flexDeltaHc
  }
}

/**
 * "Ist.o.pRZ" as SAP prints it: credited time without the stamped absences
 * (doctor's visit, vacation and sick intervals) and without the frame cut.
 */
export function uncutOf(day: DayComputed, entry?: DayEntry): number {
  const awayMin = { vacation: 0, sick: 0 }
  for (const iv of entry?.intervals ?? []) {
    if ((iv.kind === 'vacation' || iv.kind === 'sick') && iv.end !== null && iv.end > iv.start)
      awayMin[iv.kind] += iv.end - iv.start
  }
  const stampedAway = minutesToHc(awayMin.vacation) + minutesToHc(awayMin.sick)
  const credited = day.workedHc + day.absenceCreditHc - day.doctorHc - stampedAway
  return credited + minutesToHc(day.uncreditedMin)
}
