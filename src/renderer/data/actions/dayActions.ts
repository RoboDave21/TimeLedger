import { getDayEntry, planAbsenceRange, type AbsenceRangePlan } from '@shared/rules'
import type {
  Absence,
  AbsenceType,
  DateRange,
  DayEntry,
  Hc,
  IsoDate,
  TimeInterval
} from '@shared/types'
import { UserError } from '../errors'
import { commit, type UndoLabel } from '../history'
import { useAppStore } from '../store'
import { applyDayUpdate, cleanDay, sortIntervals, withDayEntry } from './dayData'
import { withHolidayYears } from './holidayActions'
import {
  assertClock,
  assertDate,
  assertHc,
  assertRange,
  ABSENCE_TYPES,
  INTERVAL_KINDS,
  optionalText,
  sameJson
} from './validate'

/**
 * Actions for one calendar day: clock times, absence, override, note, and bulk
 * replacement for imports. Project hours are in allocationActions.ts.
 * Each returns true when something changed (false = no-op) and is one undo step.
 */

/**
 * The general day update. `updater` gets the stored entry (or an empty one) and
 * returns a new entry. A day that ends up empty is removed from storage.
 */
export function updateDay(
  date: IsoDate,
  updater: (entry: DayEntry) => DayEntry,
  label: UndoLabel = 'editDay'
): boolean {
  assertDate(date)
  return commit(label, (data) => applyDayUpdate(data, date, updater))
}

function checkInterval(iv: TimeInterval): TimeInterval {
  assertClock(iv.start, 'Start')
  if (iv.end !== null) {
    assertClock(iv.end, 'End')
    if (iv.end < iv.start) throw new UserError('errors.intervalEndBeforeStart')
  }
  if (!INTERVAL_KINDS.includes(iv.kind)) throw new Error(`Unknown interval kind: ${iv.kind}`)
  const note = optionalText(iv.note)
  return note
    ? { start: iv.start, end: iv.end, kind: iv.kind, note }
    : { start: iv.start, end: iv.end, kind: iv.kind }
}

/** Replaces the clock intervals of a day (stored sorted by start time). */
export function setIntervals(date: IsoDate, intervals: TimeInterval[]): boolean {
  const checked = sortIntervals(intervals.map(checkInterval))
  return updateDay(date, (e) => ({ ...e, intervals: checked }), 'editTimes')
}

function checkAbsence(absence: Absence | undefined): Absence | undefined {
  if (absence === undefined) return undefined
  if (!ABSENCE_TYPES.includes(absence.type))
    throw new Error(`Unknown absence type: ${absence.type}`)
  if (absence.hc === undefined) return { type: absence.type }
  assertHc(absence.hc, 'Absence hours')
  return { type: absence.type, hc: absence.hc }
}

/** Sets or clears (undefined) the absence of one day. */
export function setAbsence(date: IsoDate, absence: Absence | undefined): boolean {
  const checked = checkAbsence(absence)
  return updateDay(
    date,
    (e) => ({ ...e, absence: checked }),
    absence ? 'setAbsence' : 'clearAbsence'
  )
}

/**
 * Sets a whole-day absence on the working days of a range in one undo step
 * ("Set absence for several days"). Which days: `planAbsenceRange` (weekends
 * and holidays are left out; days with clock times or project hours are
 * skipped - nothing is deleted; another absence is replaced). Returns the
 * plan that was applied (`days` empty = nothing to do).
 */
export function setAbsenceRange(range: DateRange, type: AbsenceType): AbsenceRangePlan {
  assertRange(range)
  const absence = checkAbsence({ type })
  const { data, today } = useAppStore.getState()
  const plan = planAbsenceRange(data, range, type, today)
  if (plan.days.length === 0) return plan
  commit('setAbsenceRange', (current) => {
    let next = current
    for (const date of plan.days) next = applyDayUpdate(next, date, (e) => ({ ...e, absence }))
    return next
  })
  return plan
}

/**
 * Makes a day a whole-day absence: its clock times, project hours,
 * worked hours from the time system and time credited by hand are removed and the absence is set, in
 * one undo step (undo restores everything). The day panel asks first. A
 * whole day of training keeps the project hours (its hours are worked).
 */
export function setWholeDayAbsence(date: IsoDate, type: AbsenceType): boolean {
  const absence = checkAbsence({ type })
  return updateDay(
    date,
    (e) => ({
      ...e,
      intervals: [],
      allocations: type === 'training' ? e.allocations : [],
      workedOverrideHc: undefined,
      workedOverrideSource: undefined,
      workedOverrideCoreTimeHc: undefined,
      manualCredit: undefined,
      absence
    }),
    'wholeDayAbsence'
  )
}

/**
 * Worked hours as the time system credited them (when it differs from the
 * rule result); undefined returns to the rule result. Not offered in the day
 * panel any more (a cross-check of the time system's statement sets it);
 * an existing value is shown there and can be reset.
 */
export function setWorkedOverride(date: IsoDate, hc: Hc | undefined): boolean {
  if (hc !== undefined) assertHc(hc, 'Worked hours')
  return updateDay(
    date,
    // A value set here has no known source; resetting removes the source too.
    (e) => ({
      ...e,
      workedOverrideHc: hc,
      workedOverrideSource: undefined,
      workedOverrideCoreTimeHc: undefined
    }),
    hc === undefined ? 'clearOverride' : 'setWorkedHours'
  )
}

/** Free comment of the day; empty text removes it. */
export function setDayNote(date: IsoDate, note: string): boolean {
  const text = optionalText(note)
  return updateDay(date, (e) => ({ ...e, note: text }), 'editNote')
}

/**
 * Bulk replace for imports: every given entry replaces the stored one of its
 * date (an empty entry removes it). One undo step, may span several years;
 * missing holiday years of those dates are generated in the same step.
 */
export function applyDayEntries(entries: DayEntry[], label: UndoLabel = 'importDays'): boolean {
  for (const e of entries) assertDate(e.date)
  const checked = entries.map((e) =>
    cleanDay({ ...e, intervals: sortIntervals(e.intervals.map(checkInterval)) })
  )
  return commit(label, (data) => {
    let next = data
    for (const entry of checked) {
      const current = getDayEntry(next, entry.date)
      if (current && sameJson(current, entry)) continue
      next = withDayEntry(next, entry.date, entry)
    }
    if (next === data) return data
    const years = new Set(checked.map((e) => Number(e.date.slice(0, 4))))
    return withHolidayYears(next, [...years])
  })
}
