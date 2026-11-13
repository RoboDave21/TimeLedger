/**
 * UI state of the timesheet that is not data, kept for the session only:
 * which weeks are expanded per month, project rows added to a week (until
 * they get hours), the day open in the day panel and the day briefly
 * highlighted after a jump. Components subscribe to their own slice so a
 * change in one week does not re-render the others.
 */
import { create } from 'zustand'
import type { IsoDate } from '@shared/types'

/** Section of the day panel that should get the focus when it opens. */
export type PanelFocus = 'times' | 'none'

interface TimesheetUiState {
  /** Month key "2026-10" -> expanded Mondays (absent = month not opened yet). */
  expanded: Record<string, IsoDate[]>
  /** Monday -> project ids added from a chip or the picker (until they have hours). */
  added: Record<IsoDate, string[]>
  /** Day shown in the day panel (null = closed). */
  panelDate: IsoDate | null
  panelFocus: PanelFocus
  /** Day highlighted after a jump; `token` restarts the animation for the same day. */
  flash: { date: IsoDate; token: number } | null
}

export const useTimesheetUi = create<TimesheetUiState>()(() => ({
  expanded: {},
  added: {},
  panelDate: null,
  panelFocus: 'none',
  flash: null
}))

/** Shared empty list so selectors return a stable value. */
export const NO_IDS: string[] = []

export function setExpandedWeeks(monthKey: string, mondays: IsoDate[]): void {
  useTimesheetUi.setState((s) => ({ expanded: { ...s.expanded, [monthKey]: mondays } }))
}

export function toggleWeek(monthKey: string, monday: IsoDate): void {
  useTimesheetUi.setState((s) => {
    const current = s.expanded[monthKey] ?? NO_IDS
    const next = current.includes(monday)
      ? current.filter((d) => d !== monday)
      : [...current, monday]
    return { expanded: { ...s.expanded, [monthKey]: next } }
  })
}

export function expandWeek(monthKey: string, monday: IsoDate): void {
  useTimesheetUi.setState((s) => {
    const current = s.expanded[monthKey] ?? NO_IDS
    if (current.includes(monday)) return s
    return { expanded: { ...s.expanded, [monthKey]: [...current, monday] } }
  })
}

export function addRows(monday: IsoDate, projectIds: string[]): void {
  useTimesheetUi.setState((s) => {
    const current = s.added[monday] ?? NO_IDS
    const next = [...current, ...projectIds.filter((id) => !current.includes(id))]
    return next.length === current.length ? s : { added: { ...s.added, [monday]: next } }
  })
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
