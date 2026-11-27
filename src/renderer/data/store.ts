import { create } from 'zustand'
import { todayIso } from '@shared/calendar'
import { defaultAppData } from '@shared/defaults'
import type { SystemInfo } from '@shared/ipc'
import type { AppData, IsoDate } from '@shared/types'

/**
 * The one in-memory app store (Zustand). Screens read it through the hooks in
 * ./derived and change it only through the actions in ./actions.
 *
 * Immutability rule: every change creates new objects for what changed (the
 * document, the year, the day) and keeps the identity of everything else.
 * Persistence (what to save), undo (cheap snapshots) and memoised hooks all
 * rely on that. Never mutate `data` in place.
 */

export type LoadStatus = 'loading' | 'ready' | 'error'

/**
 * saved: on disk; pending: change waits for the save delay; saving: write
 * running; error: last save failed; conflict: files changed on disk since they
 * were read (another PC, OneDrive) - nothing is saved until the user decides.
 */
export type SaveState = 'saved' | 'pending' | 'saving' | 'error' | 'conflict'

export interface AppState {
  status: LoadStatus
  errorMessage?: string
  data: AppData
  systemInfo: SystemInfo | null
  /** Today's date; kept current by initStore (survives midnight). */
  today: IsoDate
  saveState: SaveState
  /** The error message of the last failed save (a coded storage error or plain text). */
  saveProblem?: string
}

function initialState(): AppState {
  const today = todayIso()
  return {
    status: 'loading',
    data: defaultAppData(today),
    systemInfo: null,
    today,
    saveState: 'saved'
  }
}

export const useAppStore = create<AppState>()(() => initialState())

/** Current data (outside React). */
export function getData(): AppData {
  return useAppStore.getState().data
}

/** Replaces the data reference. Only history.ts and dataActions.ts call this. */
export function setData(data: AppData): void {
  useAppStore.setState({ data })
}

/** Test helper: puts the store into a known, ready state. */
export function resetStoreForTests(data: AppData, today: IsoDate): void {
  useAppStore.setState({ ...initialState(), status: 'ready', data, today }, true)
}
