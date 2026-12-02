/**
 * UI state of the "Whole month" card, kept for the session only: whether the
 * card of a month is open (collapsed by default, owner's decision 4a),
 * project rows added in the card (until they get hours) and the Whole week
 * cells that flash briefly after a spread - in the card and in expanded weeks.
 */
import { create } from 'zustand'
import type { IsoDate } from '@shared/types'

interface MonthCardUiState {
  /** Month key "2026-10" -> the card is open. */
  open: Record<string, boolean>
  /** Month key -> target keys added from the picker (until they have hours). */
  added: Record<string, string[]>
  /** A target's Whole week cells of these segments flash; `token` restarts it. */
  flash: { key: string; starts: IsoDate[]; token: number } | null
}

export const useMonthCardUi = create<MonthCardUiState>()(() => ({
  open: {},
  added: {},
  flash: null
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
