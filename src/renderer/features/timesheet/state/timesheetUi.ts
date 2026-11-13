/**
 * UI state of the timesheet that is not data: rows added or suggestions hidden
 * per week (kept for the session only), the day open in the day panel and the
 * day briefly highlighted after a jump. Cards subscribe to their own slice so
 * a change in one week does not re-render the others.
 */
import { create } from 'zustand'
import type { IsoDate } from '@shared/types'

/** Section of the day panel that should get the focus when it opens. */
export type PanelFocus = 'times' | 'none'

interface TimesheetUiState {
  /** Monday -> project ids added with "Add project" (until they have hours). */
  added: Record<IsoDate, string[]>
  /** Monday -> suggested project ids the user dismissed. */
  dismissed: Record<IsoDate, string[]>
  /** Day shown in the day panel (null = closed). */
  panelDate: IsoDate | null
  panelFocus: PanelFocus
  /** Day highlighted after a jump; `token` restarts the animation for the same day. */
  flash: { date: IsoDate; token: number } | null
}

export const useTimesheetUi = create<TimesheetUiState>()(() => ({
  added: {},
  dismissed: {},
  panelDate: null,
  panelFocus: 'none',
  flash: null
}))

/** Shared empty list so selectors return a stable value. */
export const NO_IDS: string[] = []

function addTo(map: Record<IsoDate, string[]>, monday: IsoDate, ids: string[]) {
  const current = map[monday] ?? NO_IDS
  const next = [...current, ...ids.filter((id) => !current.includes(id))]
  return next.length === current.length ? map : { ...map, [monday]: next }
}

export function addRows(monday: IsoDate, projectIds: string[]): void {
  useTimesheetUi.setState((s) => ({ added: addTo(s.added, monday, projectIds) }))
}

export function removeAddedRow(monday: IsoDate, projectId: string): void {
  useTimesheetUi.setState((s) => {
    const current = s.added[monday]
    if (!current?.includes(projectId)) return s
    return { added: { ...s.added, [monday]: current.filter((id) => id !== projectId) } }
  })
}

export function dismissSuggestion(monday: IsoDate, projectId: string): void {
  useTimesheetUi.setState((s) => ({ dismissed: addTo(s.dismissed, monday, [projectId]) }))
}

export function openDayPanel(date: IsoDate, focus: PanelFocus = 'none'): void {
  useTimesheetUi.setState({ panelDate: date, panelFocus: focus })
}

export function closeDayPanel(): void {
  useTimesheetUi.setState({ panelDate: null, panelFocus: 'none' })
}

export function flashDay(date: IsoDate): void {
  useTimesheetUi.setState((s) => ({ flash: { date, token: (s.flash?.token ?? 0) + 1 } }))
}
