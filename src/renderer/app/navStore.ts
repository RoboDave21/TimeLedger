import { create } from 'zustand'
import type { IsoDate } from '@shared/types'

/**
 * Which screen is shown. Features may import this file (and only this file
 * from app/) to navigate: `goTo('timesheet', { date: '2026-11-03' })`.
 * `params` is a new object on every goTo, so a view can react even when the
 * same date is requested twice (use it as an effect dependency).
 */

export type ViewId =
  'timesheet' | 'booking' | 'insights' | 'projects' | 'import' | 'settings' | 'gallery'

export interface NavParams {
  /** Day the view should show/focus (timesheet), or whose period to open (booking). */
  date?: IsoDate
  /** Timesheet: highlight the "Whole week" column of `date`'s week instead of the day. */
  wholeWeek?: boolean
  /** Booking: the kind of period to open around `date` (default: its month). */
  periodKind?: 'day' | 'week' | 'month'
  /** Settings: the section to show, e.g. 'booking'. */
  section?: string
  /** Projects: open this project's edit dialog (from Insights). */
  projectId?: string
}

interface NavState {
  view: ViewId
  params: NavParams
  goTo: (view: ViewId, params?: NavParams) => void
}

export const useNav = create<NavState>()((set) => ({
  view: 'timesheet',
  params: {},
  goTo: (view, params = {}) => set({ view, params: { ...params } })
}))

/** Navigate from outside React (event handlers, shortcuts). */
export function goTo(view: ViewId, params?: NavParams): void {
  useNav.getState().goTo(view, params)
}
