import { eachDay } from '@shared/calendar'
import { computeDay, getDayEntry, makeDayContext } from '@shared/rules'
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
import {
  assertClock,
  assertDate,
  assertHc,
  assertRange,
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

const ABSENCE_TYPES: readonly AbsenceType[] = ['vacation', 'sick', 'flextime', 'otherPaid']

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
 * Sets or clears the absence on every working day of a range: only days with a
 * target above 0 (weekends and holidays are skipped). Clock times and project
 * hours of those days stay. One undo step ("Set absence for several days").
 * Returns the number of working days in the range (0 = nothing to do).
 */
export function setAbsenceRange(range: DateRange, absence: Absence | undefined): number {
  assertRange(range)
  const checked = checkAbsence(absence)
  const today = useAppStore.getState().today
  let count = 0
  commit(absence ? 'setAbsenceRange' : 'clearAbsence', (data) => {
    const ctx = makeDayContext(data, today)
    let next = data
    count = 0
    for (const date of eachDay(range)) {
      // The target depends only on weekday and holidays, not on the entry.
      if (computeDay(date, undefined, ctx).targetHc <= 0) continue
      count++
      next = applyDayUpdate(next, date, (e) => ({ ...e, absence: checked }))
    }
    return next
  })
  return count
}

/** Manual worked hours for a day; undefined returns to the rule result. */
export function setWorkedOverride(date: IsoDate, hc: Hc | undefined): boolean {
  if (hc !== undefined) assertHc(hc, 'Worked hours')
  return updateDay(
    date,
    (e) => ({ ...e, workedOverrideHc: hc }),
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
 * date (an empty entry removes it). One undo step, may span several years.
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
    return next
  })
}
