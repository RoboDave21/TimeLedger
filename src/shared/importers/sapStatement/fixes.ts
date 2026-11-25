import { vacationRemainingAt } from '../../rules/vacation'
import { vacationYearOf, vacationYearRange, vacationYearStart } from '../../rules/vacationYear'
import type {
  AbsenceType,
  AppData,
  DayEntry,
  Hc,
  IsoDate,
  StatementTransfer,
  TimeInterval
} from '../../types'
import type { CarryOverFix, KindChange, MissingPayout, PeriodCheck } from './checkTypes'

/**
 * What the fixes of the SAP check write. Nothing is written automatically:
 * the store applies these when the user clicks, one undo step each.
 */

/**
 * A part-day vacation or sick absence (hours only) gives way when the day's
 * intervals now hold that kind as clock time ("12:00-16:15 Vacation" from
 * SAP): otherwise the day would count it twice. Everything else stays.
 */
export function withoutReplacedAbsence(entry: DayEntry): DayEntry {
  const absence = entry.absence
  if (!absence || absence.hc === undefined) return entry
  if (absence.type !== 'vacation' && absence.type !== 'sick') return entry
  if (!entry.intervals.some((iv) => iv.kind === absence.type)) return entry
  const { absence: _replaced, ...rest } = entry
  return rest
}

/**
 * "Take times from SAP": replaces the day's clock intervals; project hours,
 * note and the absence stay - except a part-day vacation / sick absence that
 * SAP's stampings now hold as clock time (`withoutReplacedAbsence`).
 */
export function takeTimesEntry(
  date: IsoDate,
  entry: DayEntry | undefined,
  intervals: readonly TimeInterval[]
): DayEntry {
  const copy = intervals.map((iv) => ({ ...iv }))
  return entry
    ? withoutReplacedAbsence({ ...entry, intervals: copy })
    : { date, intervals: copy, allocations: [] }
}

/** Every "take times" fix of a period, for "Take all times". */
export function takeAllTimes(check: PeriodCheck): { date: IsoDate; intervals: TimeInterval[] }[] {
  const out: { date: IsoDate; intervals: TimeInterval[] }[] = []
  for (const day of check.days) {
    if (day.differs && day.fix?.kind === 'takeTimes')
      out.push({ date: day.date, intervals: day.fix.intervals })
  }
  return out
}

/**
 * "Take kinds from SAP": only the kind of the intervals with the same start and
 * end changes; times, notes, project hours and everything else stay (a
 * part-day vacation / sick absence now held as clock time gives way, see
 * `withoutReplacedAbsence`).
 */
export function takeKindsEntry(entry: DayEntry, changes: readonly KindChange[]): DayEntry {
  const intervals = entry.intervals.map((iv) => {
    const change = changes.find((c) => c.start === iv.start && c.end === iv.end)
    return change ? { ...iv, kind: change.kind } : iv
  })
  return withoutReplacedAbsence({ ...entry, intervals })
}

/** Every "take kinds" fix of a period (the days that differ only in the kind). */
export function takeAllKinds(check: PeriodCheck): { date: IsoDate; changes: KindChange[] }[] {
  const out: { date: IsoDate; changes: KindChange[] }[] = []
  for (const day of check.days) {
    if (day.differs && day.fix?.kind === 'takeKinds')
      out.push({ date: day.date, changes: day.fix.changes })
  }
  return out
}

/**
 * "Take absence from SAP": the day becomes a whole-day absence of that type
 * (as the Timesheet's absence switch stores it). Project hours and the note
 * stay; a taken-over worked value goes (a whole-day absence has no work).
 * Only offered on days without clock times (`absenceFix`).
 */
export function takeAbsenceEntry(
  date: IsoDate,
  entry: DayEntry | undefined,
  type: AbsenceType
): DayEntry {
  const base = entry ?? { date, intervals: [], allocations: [] }
  const {
    workedOverrideHc: _settled,
    workedOverrideSource: _source,
    workedOverrideCoreTimeHc: _coreTime,
    ...rest
  } = base
  return { ...rest, absence: { type } }
}

/** Every "take absence" fix of a period, for "Take all absences". */
export function takeAllAbsences(check: PeriodCheck): { date: IsoDate; type: AbsenceType }[] {
  const out: { date: IsoDate; type: AbsenceType }[] = []
  for (const day of check.days) {
    if (day.differs && day.fix?.kind === 'takeAbsence')
      out.push({ date: day.date, type: day.fix.type })
  }
  return out
}

/** "Take over as flextime correction": a flextime adjustment of the transfer's date and amount. */
export function transferCorrection(t: StatementTransfer): { date: IsoDate; hc: Hc; note: string } {
  return { date: t.from, hc: t.hc, note: t.text }
}

/**
 * "Cancel the payout for this month": SAP booked no payout at a month end the
 * setting deducts, so that month ("YYYY-MM") goes into the skipped months
 * (`payoutSkips`) and nothing is taken off at its end. Older data may still
 * cancel a month with a +hours correction (`MissingPayout.cancelId`).
 */
export function payoutSkipMonth(missing: MissingPayout): string {
  return missing.date.slice(0, 7)
}

/**
 * "Adjust carry-over": the carry-over of the vacation year containing the
 * period end, changed by SAP - TimeLedger so that TimeLedger's remaining
 * vacation at the period end equals SAP's "Resturlaub". Null when SAP has no
 * value or both agree.
 */
export function carryOverFix(
  data: AppData,
  periodEnd: IsoDate,
  sapRemainingHc: Hc | null,
  today: IsoDate
): CarryOverFix | null {
  if (sapRemainingHc === null) return null
  const gap = sapRemainingHc - vacationRemainingAt(data, periodEnd, today)
  if (gap === 0) return null
  const start = vacationYearStart(data.settings.vacation)
  const startYear = vacationYearOf(periodEnd, start)
  const { from, to } = vacationYearRange(startYear, start)
  const oldHc = data.settings.vacation.carryOverHcByYear[String(startYear)] ?? 0
  return { startYear, from, to, oldHc, newHc: oldHc + gap, sapHc: sapRemainingHc }
}
