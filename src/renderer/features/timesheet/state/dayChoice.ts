/**
 * Answers "What was this day?" for a day (day panel, day right-click menu):
 * - Worked: removes a whole-day absence (a part-day absence stays).
 * - Vacation / Sick / Flextime off / Short-time work / Training: sets the
 *   whole-day absence at once on a day without clock times and project hours
 *   (training: without clock times; its project hours stay). Where those are entered it
 *   never switches silently: the choice waits (`pendingAbsence`) and the day
 *   panel shows a short notice in place - what will be deleted, "Delete
 *   times" and "Cancel" (panel/SwitchNotice.tsx). No dialog. Confirming is
 *   one undo step that restores everything.
 * `removeWorkForAbsence` is for old data that already has both (whole-day
 * absence and times): its note names what is there, the button deletes it.
 */
import { getDayEntry, hasWorkEntries } from '@shared/rules'
import type { AbsenceType, IsoDate } from '@shared/types'
import { getData, setAbsence, setWholeDayAbsence } from '@renderer/data'
import { dayChoiceOf, type DayChoice } from '../logic/dayChoice'
import { openDayPanel, setPendingAbsence, useTimesheetUi } from './timesheetUi'

/** Sets the answer of the day, or - on a day with times - shows the notice in the day panel. */
export function chooseDay(date: IsoDate, choice: DayChoice): void {
  setPendingAbsence(null)
  const entry = getDayEntry(getData(), date)
  if (choice === dayChoiceOf(entry)) return
  if (choice === 'worked') {
    setAbsence(date, undefined)
    return
  }
  if (!hasWorkEntries(entry, choice)) {
    setAbsence(date, { type: choice })
    return
  }
  if (useTimesheetUi.getState().panelDate !== date) openDayPanel(date)
  setPendingAbsence({ date, type: choice })
}

/** "Delete times": removes times, project hours and taken-over hours, sets the absence. */
export function confirmPendingAbsence(): void {
  const pending = useTimesheetUi.getState().pendingAbsence
  if (!pending) return
  setPendingAbsence(null)
  setWholeDayAbsence(pending.date, pending.type)
}

export function cancelPendingAbsence(): void {
  setPendingAbsence(null)
}

/** Old data: a whole-day absence with times or project hours. Removes them (one undo step). */
export function removeWorkForAbsence(date: IsoDate, type: AbsenceType): void {
  setWholeDayAbsence(date, type)
}
