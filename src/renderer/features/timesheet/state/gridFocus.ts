/**
 * Keyboard focus across all week cards. Each card registers the layout of its
 * hour cells (rows and visible days); a key press asks gridTarget (pure) where
 * to go and focuses that cell's input, found by its `data-cell` attribute.
 * Module-level registry instead of React state: layouts change rarely and
 * nothing needs to re-render when they do.
 */
import type { IsoDate } from '@shared/types'
import { cellKey, gridTarget, type CellPos, type GridMove, type GridWeek } from '../logic/gridNav'

const layouts = new Map<IsoDate, GridWeek>()
let sorted: GridWeek[] | null = null

export function registerWeekLayout(layout: GridWeek): void {
  layouts.set(layout.monday, layout)
  sorted = null
}

export function unregisterWeekLayout(monday: IsoDate, layout: GridWeek): void {
  // Only remove our own entry (a re-render may already have registered a newer one).
  if (layouts.get(monday) === layout) layouts.delete(monday)
  sorted = null
}

/** The rows of an expanded week in their order ([] when the week is not open). */
export function weekRowsOf(start: IsoDate): readonly string[] {
  return layouts.get(start)?.rows ?? []
}

function allWeeks(): GridWeek[] {
  sorted ??= [...layouts.values()].sort((a, b) => (a.monday < b.monday ? -1 : 1))
  return sorted
}

function cellInput(pos: CellPos): HTMLInputElement | null {
  return document.querySelector<HTMLInputElement>(`input[data-cell="${cellKey(pos)}"]`)
}

/** Focuses a cell's input; returns false when it is not rendered. */
export function focusCell(pos: CellPos): boolean {
  const el = cellInput(pos)
  if (!el) return false
  el.focus()
  el.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  return true
}

/** Moves the focus from a cell; returns false when there is no target (e.g. the last week). */
export function moveFocus(from: CellPos, move: GridMove): boolean {
  const target = gridTarget(allWeeks(), from, move)
  return target ? focusCell(target) : false
}

/**
 * Focuses a cell that is about to be rendered (e.g. a row that was just added
 * from a picker): waits until React has rendered it and the closing picker has
 * returned the focus to its button, then retries briefly until the input exists.
 */
export function focusCellSoon(pos: CellPos, attempts = 10): void {
  window.setTimeout(() => {
    if (!focusCell(pos) && attempts > 1) focusCellSoon(pos, attempts - 1)
  }, 30)
}
