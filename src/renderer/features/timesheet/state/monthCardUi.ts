/**
 * UI state of the "Whole month" card, kept for the session only: whether the
 * card of a month is open (collapsed by default, owner's decision 4a),
 * project rows added in the card (until they get hours), where a removed row
 * comes back with Undo, the row that flashes after "Change project" and the
 * Whole week cells that flash briefly after a spread - in the card and in
 * expanded weeks.
 */
import { create } from 'zustand'
import { keyListsAfterMerge, onProjectsMerged } from '@renderer/data'
import type { IsoDate } from '@shared/types'
import { withKeyAt, withoutKey } from '../logic/rowRemove'
import type { RowPlace } from '../logic/weekRows'

interface MonthCardUiState {
  /** Month key "2026-10" -> the card is open. */
  open: Record<string, boolean>
  /** Month key -> target keys added from the picker (until they have hours). */
  added: Record<string, string[]>
  /** Month key -> where a removed row comes back with Undo (logic/weekRows.ts). */
  place: Record<string, RowPlace>
  /** A target's Whole week cells of these segments flash; `token` restarts it. */
  flash: { key: string; starts: IsoDate[]; token: number } | null
  /** The row that flashes after "Change project"; `token` restarts it. */
  rowFlash: { monthKey: string; key: string; token: number } | null
}

export const useMonthCardUi = create<MonthCardUiState>()(() => ({
  open: {},
  added: {},
  place: {},
  flash: null,
  rowFlash: null
}))

const FLASH_MS = 2000

export function toggleMonthCard(monthKey: string): void {
  useMonthCardUi.setState((s) => ({ open: { ...s.open, [monthKey]: !s.open[monthKey] } }))
}

export function addMonthRow(monthKey: string, key: string): void {
  useMonthCardUi.setState((s) => {
    const current = s.added[monthKey] ?? []
    return current.includes(key) ? s : { added: { ...s.added, [monthKey]: [...current, key] } }
  })
}

/**
 * "Remove row": the row leaves the rows added to the card; `place` is where
 * Undo brings it back. Returns its place in the added rows (-1: not added).
 */
export function hideMonthRow(monthKey: string, key: string, place?: RowPlace): number {
  const { list, at } = withoutKey(useMonthCardUi.getState().added[monthKey] ?? [], key)
  useMonthCardUi.setState((s) => ({
    added: at < 0 ? s.added : { ...s.added, [monthKey]: list },
    place: place ? { ...s.place, [monthKey]: place } : s.place
  }))
  return at
}

/** Undo of `hideMonthRow` for a row added by hand (`at` >= 0). */
export function showMonthRowAgain(monthKey: string, key: string, at: number): void {
  if (at < 0) return
  useMonthCardUi.setState((s) => ({
    added: { ...s.added, [monthKey]: withKeyAt(s.added[monthKey] ?? [], key, at) }
  }))
}

/**
 * "Change project" of a month row (before the data change): an empty row
 * (`empty`: nothing moved) becomes the new one in the added rows; the new
 * row flashes briefly.
 */
export function monthRowSwapped(monthKey: string, from: string, to: string, empty: boolean): void {
  const token = (useMonthCardUi.getState().rowFlash?.token ?? 0) + 1
  useMonthCardUi.setState((s) => {
    const added = (s.added[monthKey] ?? []).filter((k) => k !== from && k !== to)
    return {
      added: { ...s.added, [monthKey]: empty ? [...added, to] : added },
      rowFlash: { monthKey, key: to, token }
    }
  })
  window.setTimeout(() => {
    if (useMonthCardUi.getState().rowFlash?.token === token)
      useMonthCardUi.setState({ rowFlash: null })
  }, FLASH_MS)
}

/** The changed Whole week cells of a target flash (then the flash ends by itself). */
export function flashWeekCells(key: string, starts: IsoDate[]): void {
  const token = (useMonthCardUi.getState().flash?.token ?? 0) + 1
  useMonthCardUi.setState({ flash: { key, starts, token } })
  window.setTimeout(() => {
    if (useMonthCardUi.getState().flash?.token === token) useMonthCardUi.setState({ flash: null })
  }, FLASH_MS)
}

/** Whether the Whole week cell of `key` in segment `start` flashes now. */
export function useWeekCellFlash(start: IsoDate, key: string): boolean {
  return useMonthCardUi((s) => s.flash?.key === key && s.flash.starts.includes(start))
}

// Two projects merged (Projects screen): rows added in the card follow the kept project.
onProjectsMerged((merged) =>
  useMonthCardUi.setState((s) => ({ added: keyListsAfterMerge(s.added, merged) }))
)
