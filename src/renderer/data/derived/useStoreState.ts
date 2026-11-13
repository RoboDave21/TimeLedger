import type { SystemInfo } from '@shared/ipc'
import type { IsoDate, Settings } from '@shared/types'
import {
  redo,
  selectCanRedo,
  selectCanUndo,
  selectRedoLabel,
  selectUndoLabel,
  undo,
  useHistoryStore,
  type UndoLabel
} from '../history'
import { useAppStore, type LoadStatus, type SaveState } from '../store'

/** Hooks for plain store state: today, settings, load/save status, undo/redo. */

/** Today's date (updates at midnight). */
export function useToday(): IsoDate {
  return useAppStore((s) => s.today)
}

/** The whole settings document. */
export function useSettings(): Settings {
  return useAppStore((s) => s.data.settings)
}

/** 'loading' | 'ready' | 'error' and the error text, for the app shell. */
export function useLoadStatus(): { status: LoadStatus; errorMessage?: string } {
  const status = useAppStore((s) => s.status)
  const errorMessage = useAppStore((s) => s.errorMessage)
  return { status, errorMessage }
}

/** App version, data folder, dev flag, corrupt files (null until loaded). */
export function useSystemInfo(): SystemInfo | null {
  return useAppStore((s) => s.systemInfo)
}

/** 'saved' | 'pending' | 'saving' | 'error' for a save indicator. */
export function useSaveState(): SaveState {
  return useAppStore((s) => s.saveState)
}

export interface UndoRedo {
  canUndo: boolean
  canRedo: boolean
  /** Label of the step undo would revert, e.g. "Edit times". */
  undoLabel?: UndoLabel
  redoLabel?: UndoLabel
  undo: () => boolean
  redo: () => boolean
}

/** Undo/redo state and functions for buttons and keyboard shortcuts. */
export function useUndoRedo(): UndoRedo {
  const canUndo = useHistoryStore(selectCanUndo)
  const canRedo = useHistoryStore(selectCanRedo)
  const undoLabel = useHistoryStore(selectUndoLabel)
  const redoLabel = useHistoryStore(selectRedoLabel)
  return { canUndo, canRedo, undoLabel, redoLabel, undo, redo }
}
