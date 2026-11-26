/**
 * UI state of the timesheet that is not data, kept for the session only:
 * which weeks are expanded per month, project rows added to a week (until
 * they get hours), the day open in the day panel and the day briefly
 * highlighted after a jump, and a whole-day absence waiting for "delete
 * times" in the day panel. Components subscribe to their own slice so a
 * change in one week does not re-render the others.
 */
import { create } from 'zustand'
import type { AbsenceType, IsoDate } from '@shared/types'

/** Section of the day panel that should get the focus when it opens. */
export type PanelFocus = 'times' | 'none'

interface TimesheetUiState {
  /** Month key "2026-10" -> expanded week segments, by segment start (absent = month not opened yet). */
  expanded: Record<string, IsoDate[]>
  /** Segment start -> project ids added from the picker (until they have hours). */
  added: Record<IsoDate, string[]>
  /** Day shown in the day panel (null = closed). */
  panelDate: IsoDate | null
  panelFocus: PanelFocus
  /**
   * Day highlighted after a jump; `token` restarts the animation for the same
   * day. With `wholeWeek` the "Whole week" column of that day's week is
   * highlighted instead (a link to week-level hours, e.g. from SAP Booking).
   */
  flash: { date: IsoDate; token: number; wholeWeek?: boolean } | null
  /**
   * A whole-day absence chosen for a day with clock times or project hours:
   * the day panel shows the notice "... will be deleted" with "Delete times"
   * and "Cancel" (state/dayChoice.ts). Cleared when the panel shows another day.
   */
  pendingAbsence: { date: IsoDate; type: AbsenceType } | null
}

export const useTimesheetUi = create<TimesheetUiState>()(() => ({
  expanded: {},
  added: {},
  panelDate: null,
  panelFocus: 'none',
  flash: null,
  pendingAbsence: null
}))

/** Shared empty list so selectors return a stable value. */
export const NO_IDS: string[] = []

export function setExpandedWeeks(monthKey: string, starts: IsoDate[]): void {
  useTimesheetUi.setState((s) => ({ expanded: { ...s.expanded, [monthKey]: starts } }))
}

export function toggleWeek(monthKey: string, start: IsoDate): void {
  useTimesheetUi.setState((s) => {
    const current = s.expanded[monthKey] ?? NO_IDS
    const next = current.includes(start) ? current.filter((d) => d !== start) : [...current, start]
    return { expanded: { ...s.expanded, [monthKey]: next } }
  })
}

export function expandWeek(monthKey: string, start: IsoDate): void {
  useTimesheetUi.setState((s) => {
    const current = s.expanded[monthKey] ?? NO_IDS
    if (current.includes(start)) return s
    return { expanded: { ...s.expanded, [monthKey]: [...current, start] } }
  })
}

export function addRows(start: IsoDate, projectIds: string[]): void {
  useTimesheetUi.setState((s) => {
    const current = s.added[start] ?? NO_IDS
    const next = [...current, ...projectIds.filter((id) => !current.includes(id))]
    return next.length === current.length ? s : { added: { ...s.added, [start]: next } }
  })
}

export function openDayPanel(date: IsoDate, focus: PanelFocus = 'none'): void {
  useTimesheetUi.setState((s) => ({
    panelDate: date,
    panelFocus: focus,
    pendingAbsence: s.pendingAbsence?.date === date ? s.pendingAbsence : null
  }))
}

export function closeDayPanel(): void {
  useTimesheetUi.setState({ panelDate: null, panelFocus: 'none', pendingAbsence: null })
}

/**
 * The screen is left: the day panel stays open on its day for the return
 * (every screen keeps its place for the session), but it does not grab the
 * focus again and a waiting "delete times?" question is dropped.
 */
export function leaveTimesheet(): void {
  useTimesheetUi.setState({ panelFocus: 'none', pendingAbsence: null })
}

export function setPendingAbsence(pending: TimesheetUiState['pendingAbsence']): void {
  useTimesheetUi.setState({ pendingAbsence: pending })
}

export function flashDay(date: IsoDate, wholeWeek = false): void {
  useTimesheetUi.setState((s) => ({
    flash: { date, token: (s.flash?.token ?? 0) + 1, ...(wholeWeek ? { wholeWeek } : {}) }
  }))
}
