import { useEffect, useLayoutEffect, useRef } from 'react'
import { create } from 'zustand'
import type { IsoDate } from '@shared/types'
import { lastParamsOf, lastScrollOf, rememberLeft, resetScreenMemory } from './screenMemory'

/**
 * Which screen is shown, and the back / forward history across screens.
 * Features may import this file (and only this file from app/) to navigate:
 * `goTo('timesheet', { date: '2026-11-03' })`.
 * `params` is a new object on every navigation, so a view can react even when
 * the same date is requested twice (use it as an effect dependency).
 *
 * History rule (docs/features/app-shell.md): an entry is made only when the
 * screen changes (sidebar, Ctrl+1..7, a link to another screen). Moving
 * around inside a screen (stepping periods, PageDown, choosing a section, a
 * link to the same screen) makes no entry; instead the entry remembers how
 * the screen was left, so Back returns to exactly that.
 *
 * Every screen keeps its place for the session: opening a screen without
 * params (sidebar, Ctrl+1..7, a plain `goTo('import')`) brings it back as it
 * was last left (its snapshot and scroll position, screenMemory.ts). A goTo
 * with params asks for a specific place and gets exactly that, from the top.
 */

export type ViewId =
  'timesheet' | 'booking' | 'insights' | 'projects' | 'import' | 'check' | 'settings' | 'gallery'

/** Places that open the Timesheet through a link and get a "Back to ..." link there. */
export type BackOrigin = 'booking' | 'sapCheck' | 'insights'

/** The screen each back-link origin returns to. */
export const BACK_ORIGIN_VIEW: Record<BackOrigin, ViewId> = {
  booking: 'booking',
  sapCheck: 'check',
  insights: 'insights'
}

export interface NavParams {
  /** Day the view should show/focus (timesheet), or whose period to open (booking). */
  date?: IsoDate
  /** Timesheet: highlight the "Whole week" column of `date`'s week instead of the day. */
  wholeWeek?: boolean
  /** Booking: the kind of period to open around `date` (default: its month). */
  periodKind?: 'day' | 'week' | 'month'
  /** Settings: the section to show, e.g. 'booking'. Import: the tab to show, e.g. 'projectList'. */
  section?: string
  /** Projects: open this project's edit dialog (from Insights). */
  projectId?: string
  /** Reached through a link from here: the screen may show a quiet "Back to ..." link. */
  from?: BackOrigin
  /**
   * Set by Back / Forward: the view's own snapshot of how it was left (see
   * `useNavSnapshot`). Only the view that wrote it reads it.
   */
  restore?: unknown
}

/**
 * Where the content area should scroll once a new screen is drawn (a new
 * object on every change of screen, applied by AppShell).
 */
export interface NavArrival {
  scrollTop: number
}

interface NavEntry {
  view: ViewId
  params: NavParams
}

interface NavState {
  view: ViewId
  params: NavParams
  /** Earlier screens, the most recent last. */
  past: NavEntry[]
  /** Screens left by Back, the next one last. */
  future: NavEntry[]
  /** Set on every change of screen; null before the first one. */
  arrival: NavArrival | null
  goTo: (view: ViewId, params?: NavParams) => void
}

/** Enough for any real session; the oldest entries are dropped. */
const MAX_ENTRIES = 50

/** How each mounted view describes its current state (registered by useNavSnapshot). */
const snapshots = new Map<ViewId, () => NavParams>()

/** The current screen as a history entry: its snapshot, plus the back link it showed. */
function leaving(s: NavState): NavEntry {
  const snapshot = snapshots.get(s.view)?.() ?? {}
  rememberLeft(s.view, snapshot)
  const params = s.params.from ? { ...snapshot, from: s.params.from } : snapshot
  return { view: s.view, params }
}

export const useNav = create<NavState>()((set, get) => ({
  view: 'timesheet',
  params: {},
  past: [],
  future: [],
  arrival: null,
  goTo: (view, params = {}) => {
    const s = get()
    if (view === s.view) {
      // Same screen: no new entry. A link inside the screen keeps its back link;
      // the sidebar / shortcut (no params) drops it.
      const keep = Object.keys(params).length > 0 && !params.from && s.params.from
      set({ params: keep ? { ...params, from: s.params.from } : { ...params } })
      return
    }
    // No params = the sidebar or a shortcut: the screen as it was last left.
    const entry = leaving(s)
    const place = Object.keys(params).length > 0
    set({
      view,
      params: place ? { ...params } : lastParamsOf(view),
      past: [...s.past, entry].slice(-MAX_ENTRIES),
      future: [],
      arrival: { scrollTop: place ? 0 : lastScrollOf(view) }
    })
  }
}))

/** Navigate from outside React (event handlers, shortcuts). */
export function goTo(view: ViewId, params?: NavParams): void {
  useNav.getState().goTo(view, params)
}

/** Back to the previous screen as it was left. Returns false when there is none. */
export function goBack(): boolean {
  const s = useNav.getState()
  const target = s.past[s.past.length - 1]
  if (!target) return false
  const entry = leaving(s)
  useNav.setState({
    view: target.view,
    params: { ...target.params },
    past: s.past.slice(0, -1),
    future: [...s.future, entry],
    arrival: { scrollTop: lastScrollOf(target.view) }
  })
  return true
}

/** Forward again after Back. Returns false when there is nothing to go forward to. */
export function goForward(): boolean {
  const s = useNav.getState()
  const target = s.future[s.future.length - 1]
  if (!target) return false
  const entry = leaving(s)
  useNav.setState({
    view: target.view,
    params: { ...target.params },
    past: [...s.past, entry],
    future: s.future.slice(0, -1),
    arrival: { scrollTop: lastScrollOf(target.view) }
  })
  return true
}

/**
 * Follow a "Back to ..." link: Back when the previous screen is that origin
 * (so it looks as it was left), otherwise simply open the origin's screen.
 */
export function goBackTo(origin: BackOrigin): void {
  const view = BACK_ORIGIN_VIEW[origin]
  const past = useNav.getState().past
  if (past[past.length - 1]?.view === view) goBack()
  else goTo(view)
}

/**
 * Lets a view describe how it looks, so Back / Forward can bring it back like
 * that: `snapshot` returns params (e.g. `{ restore: { month } }`) and is called
 * when the screen is left. Without a snapshot an entry has no params and the
 * view simply shows its in-memory state. The same snapshot is what the
 * sidebar brings back (screenMemory.ts).
 */
export function useNavSnapshot(view: ViewId, snapshot: () => NavParams): void {
  const ref = useRef(snapshot)
  useLayoutEffect(() => {
    ref.current = snapshot
  })
  useEffect(() => registerNavSnapshot(view, () => ref.current()), [view])
}

/** The non-hook form of useNavSnapshot; returns the function that removes it. */
export function registerNavSnapshot(view: ViewId, snapshot: () => NavParams): () => void {
  snapshots.set(view, snapshot)
  return () => {
    if (snapshots.get(view) === snapshot) snapshots.delete(view)
  }
}

/** For tests: start with an empty history on the Timesheet. */
export function resetNavForTests(): void {
  snapshots.clear()
  resetScreenMemory()
  useNav.setState({ view: 'timesheet', params: {}, past: [], future: [], arrival: null })
}
