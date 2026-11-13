import { create } from 'zustand'
import type { AppData } from '@shared/types'
import type { Messages } from '@renderer/i18n'
import { getData, setData } from './store'

/**
 * Undo/redo and the single entry point for data changes (`commit`).
 *
 * A history step is just the previous `data` reference plus a label. Thanks to
 * structural sharing (see store.ts) a snapshot costs almost nothing. Undo/redo
 * only swap the data reference, so they are saved like any other change.
 */

/** Key of an undo step's name in the dictionaries (`undo.editTimes` = "Edit times"). */
export type UndoLabel = keyof Messages['undo']

export interface HistoryStep {
  data: AppData
  /** What the change did, e.g. 'editTimes'; the shell shows it as "Undo: Edit times". */
  label: UndoLabel
}

interface HistoryState {
  past: HistoryStep[]
  future: HistoryStep[]
}

export const MAX_HISTORY = 100

export const useHistoryStore = create<HistoryState>()(() => ({ past: [], future: [] }))

let batchDepth = 0

function pushPast(step: HistoryStep): void {
  const past = [...useHistoryStore.getState().past, step].slice(-MAX_HISTORY)
  useHistoryStore.setState({ past, future: [] })
}

/**
 * Applies `recipe` to the current data. `recipe` must return the same object
 * when nothing changes, otherwise a new object (never mutate). Records one undo
 * step unless called inside `batch`. Returns true when the data changed.
 */
export function commit(label: UndoLabel, recipe: (data: AppData) => AppData): boolean {
  const before = getData()
  const after = recipe(before)
  if (after === before) return false
  if (batchDepth === 0) pushPast({ data: before, label })
  setData(after)
  return true
}

/**
 * Applies an additive, idempotent change (like generating a missing holiday
 * year) without an undo step. It is applied to every history snapshot too, so
 * undo/redo never takes it away again.
 */
export function commitSilently(recipe: (data: AppData) => AppData): boolean {
  const before = getData()
  const after = recipe(before)
  if (after === before) return false
  const { past, future } = useHistoryStore.getState()
  const patch = (s: HistoryStep): HistoryStep => ({ ...s, data: recipe(s.data) })
  useHistoryStore.setState({ past: past.map(patch), future: future.map(patch) })
  setData(after)
  return true
}

/** Runs `fn` (which may call several actions) as one undo step. Nested batches join the outer one. */
export function batch<T>(label: UndoLabel, fn: () => T): T {
  const before = getData()
  batchDepth++
  try {
    return fn()
  } finally {
    batchDepth--
    if (batchDepth === 0 && getData() !== before) pushPast({ data: before, label })
  }
}

export function undo(): boolean {
  const { past, future } = useHistoryStore.getState()
  const step = past[past.length - 1]
  if (!step) return false
  useHistoryStore.setState({
    past: past.slice(0, -1),
    future: [...future, { data: getData(), label: step.label }]
  })
  setData(step.data)
  return true
}

export function redo(): boolean {
  const { past, future } = useHistoryStore.getState()
  const step = future[future.length - 1]
  if (!step) return false
  useHistoryStore.setState({
    past: [...past, { data: getData(), label: step.label }],
    future: future.slice(0, -1)
  })
  setData(step.data)
  return true
}

/** Forgets all steps (after loading or replacing all data). */
export function clearHistory(): void {
  useHistoryStore.setState({ past: [], future: [] })
}

/** Selectors for the history store. */
export const selectCanUndo = (s: HistoryState): boolean => s.past.length > 0
export const selectCanRedo = (s: HistoryState): boolean => s.future.length > 0
export const selectUndoLabel = (s: HistoryState): UndoLabel | undefined =>
  s.past[s.past.length - 1]?.label
export const selectRedoLabel = (s: HistoryState): UndoLabel | undefined =>
  s.future[s.future.length - 1]?.label
