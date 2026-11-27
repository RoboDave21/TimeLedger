import { DOC_NAMES, type TimeLedgerApi } from '@shared/ipc'
import { readStorageError, type SaveChanges } from '@shared/saving'
import type { AppData } from '@shared/types'
import { getData, useAppStore, type SaveState } from './store'

/**
 * Saves changes automatically. It remembers the `data` that is on disk and,
 * ~400 ms after the last change, sends every document and every year whose
 * object identity differs from it as ONE change (main writes it as one batch,
 * see docs/features/data-storage.md). Never runs two saves at once. After an
 * error it tries again on the next change or flush. When files changed on
 * disk since they were read ('conflict', e.g. the other PC through OneDrive)
 * it stops saving until the user decides (keep mine / reload).
 */

export const SAVE_DELAY_MS = 400

export type PersistenceApi = Pick<TimeLedgerApi, 'saveChanges'>

export interface FlushOptions {
  /** Write over files that changed on disk ("keep my version"). */
  overwrite?: boolean
}

export interface Persistence {
  /** Saves everything pending right now; true when everything is on disk. */
  flush(options?: FlushOptions): Promise<boolean>
  /** Declares `data` as what is on disk (after loading). */
  markSaved(data: AppData): void
  stop(): void
}

let active: Persistence | null = null

/**
 * Saves everything pending now. Resolves true when all data is on disk, false
 * when saving failed (the save indicator shows why). Safe to call when
 * persistence is not running (nothing to save: true).
 */
export function flushNow(options?: FlushOptions): Promise<boolean> {
  return active ? active.flush(options) : Promise.resolve(true)
}

/** After a conflict: write my version over the files that changed on disk. */
export function keepMyVersion(): Promise<boolean> {
  return flushNow({ overwrite: true })
}

/** Declares `data` as saved (used after reloading from disk). */
export function markSaved(data: AppData): void {
  active?.markSaved(data)
}

function setSaveState(saveState: SaveState, saveProblem?: string): void {
  const s = useAppStore.getState()
  if (s.saveState !== saveState || s.saveProblem !== saveProblem)
    useAppStore.setState({ saveState, saveProblem })
}

/** What differs between `onDisk` and `target` (by object identity). */
export function changesBetween(onDisk: AppData, target: AppData): SaveChanges {
  const changes: SaveChanges = { docs: {}, days: {} }
  for (const name of DOC_NAMES) {
    if (target[name] !== onDisk[name]) (changes.docs as Record<string, unknown>)[name] = target[name]
  }
  for (const year of new Set([...Object.keys(onDisk.days), ...Object.keys(target.days)])) {
    if (target.days[year] !== onDisk.days[year]) changes.days[year] = target.days[year] ?? {}
  }
  return changes
}

/** Starts automatic saving. `saved` is the data currently on disk. Replaces a running instance. */
export function startPersistence(
  api: PersistenceApi,
  saved: AppData,
  delayMs = SAVE_DELAY_MS
): Persistence {
  active?.stop()
  let onDisk = saved
  let timer: ReturnType<typeof setTimeout> | undefined
  let running: Promise<boolean> | null = null

  const clearTimer = (): void => {
    if (timer !== undefined) clearTimeout(timer)
    timer = undefined
  }
  const schedule = (): void => {
    clearTimer()
    timer = setTimeout(() => void flush(), delayMs)
  }

  async function writeChanges(target: AppData, options: FlushOptions): Promise<boolean> {
    setSaveState('saving')
    try {
      await api.saveChanges(changesBetween(onDisk, target), options)
      // Every part now matches `target`; keeping its identity makes the next comparison cheap.
      onDisk = target
      if (getData() === target) setSaveState('saved')
      else {
        setSaveState('pending')
        schedule()
      }
      return true
    } catch (err) {
      console.error('[persistence] save failed', err)
      const message = err instanceof Error ? err.message : String(err)
      const conflict = readStorageError(message)?.code === 'conflict'
      setSaveState(conflict ? 'conflict' : 'error', message)
      return false
    }
  }

  async function flush(options: FlushOptions = {}): Promise<boolean> {
    clearTimer()
    while (running) await running
    const target = getData()
    if (target === onDisk) return true
    running = writeChanges(target, options)
    try {
      return await running
    } finally {
      running = null
    }
  }

  const unsubscribe = useAppStore.subscribe((state, prev) => {
    if (state.data === prev.data) return
    if (state.data === onDisk && !running) {
      clearTimer()
      setSaveState('saved')
      return
    }
    // Changed on disk: no automatic saving until the user decided (keep mine / reload).
    if (state.saveState === 'conflict') return
    setSaveState('pending')
    schedule()
  })

  const onHidden = (): void => {
    if (document.visibilityState === 'hidden' && useAppStore.getState().saveState !== 'conflict')
      void flush()
  }
  const onUnload = (): void => void flush()
  const hasWindow = typeof window !== 'undefined'
  if (hasWindow) {
    window.addEventListener('beforeunload', onUnload)
    document.addEventListener('visibilitychange', onHidden)
  }

  const instance: Persistence = {
    flush,
    markSaved(data) {
      onDisk = data
      if (getData() === data) {
        clearTimer()
        setSaveState('saved')
      }
    },
    stop() {
      clearTimer()
      unsubscribe()
      if (hasWindow) {
        window.removeEventListener('beforeunload', onUnload)
        document.removeEventListener('visibilitychange', onHidden)
      }
      if (active === instance) active = null
    }
  }
  active = instance
  if (getData() !== onDisk) {
    setSaveState('pending')
    schedule()
  }
  return instance
}
