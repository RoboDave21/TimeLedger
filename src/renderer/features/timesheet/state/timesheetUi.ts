/**
 * UI state of the timesheet that is not data, kept for the session only:
 * which weeks are expanded per month, project rows added to a week (until
 * they get hours), the day open in the day panel and the day briefly
 * highlighted after a jump, a whole-day absence waiting for "delete
 * times" in the day panel, and the "Change project" search of a row (which
 * row, the row that flashes after a change, where a new row goes). Components subscribe to their own slice so a
 * change in one week does not re-render the others.
 */
import { create } from 'zustand'
import { keyListsAfterMerge, onProjectsMerged } from '@renderer/data'
import type { AbsenceType, IsoDate } from '@shared/types'
import type { CellPos } from '../logic/gridNav'
import { withKeyAt, withoutKey } from '../logic/rowRemove'
import type { RowPlace } from '../logic/weekRows'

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
  /**
   * The row whose "Change project" search is open (segment start + row id);
   * `cell` is the cell F2 was pressed in (the focus goes back there).
   */
  rowSwap: { start: IsoDate; id: string; cell?: CellPos } | null
  /** A row that flashes briefly (after its project was changed); `token` restarts it. */
  rowFlash: { start: IsoDate; id: string; token: number } | null
  /** Segment start -> a new row that goes right below another one (logic/weekRows.ts). */
  rowPlace: Record<IsoDate, RowPlace>
}

export const useTimesheetUi = create<TimesheetUiState>()(() => ({
  expanded: {},
  added: {},
  panelDate: null,
  panelFocus: 'none',
  flash: null,
  pendingAbsence: null,
  rowSwap: null,
  rowFlash: null,
  rowPlace: {}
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

/**
 * "Remove row": the row leaves the rows added to the week (else it would stay
 * as an empty row); `place` is where Undo brings it back. Returns its place
 * in the added rows (-1: it was not added by hand).
 */
export function hideRow(start: IsoDate, id: string, place?: RowPlace): number {
  const { list, at } = withoutKey(useTimesheetUi.getState().added[start] ?? NO_IDS, id)
  useTimesheetUi.setState((s) => ({
    added: at < 0 ? s.added : { ...s.added, [start]: list },
    rowPlace: place ? { ...s.rowPlace, [start]: place } : s.rowPlace
  }))
  return at
}

/** Undo of `hideRow` for a row added by hand (`at` >= 0). */
export function showRowAgain(start: IsoDate, id: string, at: number): void {
  if (at < 0) return
  useTimesheetUi.setState((s) => ({
    added: { ...s.added, [start]: withKeyAt(s.added[start] ?? NO_IDS, id, at) }
  }))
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

export function openRowSwap(start: IsoDate, id: string, cell?: CellPos): void {
  useTimesheetUi.setState({ rowSwap: { start, id, ...(cell ? { cell } : {}) } })
}

export function closeRowSwap(): void {
  useTimesheetUi.setState({ rowSwap: null })
}

/**
 * A row's project changes (call it before the data change): the row flashes,
 * the old id leaves the added rows - an empty row (`empty`: nothing moved)
 * becomes the new one there - and a new row goes right below the old one if
 * that one stays (a split week). Rows with hours need no entry; undo then
 * brings the old row back at the same place (logic/weekRows.ts).
 */
export function rowSwapped(start: IsoDate, from: string, to: string, empty: boolean): void {
  const token = (useTimesheetUi.getState().rowFlash?.token ?? 0) + 1
  // The flash ends (a row shown again later must not flash again).
  window.setTimeout(() => {
    if (useTimesheetUi.getState().rowFlash?.token === token)
      useTimesheetUi.setState({ rowFlash: null })
  }, 2000)
  useTimesheetUi.setState((s) => {
    const added = (s.added[start] ?? NO_IDS).filter((id) => id !== from && id !== to)
    return {
      added: { ...s.added, [start]: empty ? [...added, to] : added },
      rowFlash: { start, id: to, token },
      rowPlace: { ...s.rowPlace, [start]: { id: to, after: from } }
    }
  })
}

// Two projects merged (Projects screen): rows added by hand follow the kept project.
onProjectsMerged((merged) =>
  useTimesheetUi.setState((s) => ({ added: keyListsAfterMerge(s.added, merged) }))
)
