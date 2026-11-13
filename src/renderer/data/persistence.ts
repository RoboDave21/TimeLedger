import { DOC_NAMES, type TimeLedgerApi } from '@shared/ipc'
import type { AppData, YearDays } from '@shared/types'
import { getData, useAppStore, type SaveState } from './store'

/**
 * Saves changes automatically. It remembers the `data` that is on disk and,
 * ~400 ms after the last change, writes every document and every year whose
 * object identity differs from it (see the immutability rule in store.ts).
 * Never runs two saves at once. After an error it tries again on the next
 * change or flush.
 */

export const SAVE_DELAY_MS = 400

export type PersistenceApi = Pick<TimeLedgerApi, 'saveDoc' | 'saveDays'> &
  Partial<Pick<TimeLedgerApi, 'onBeforeClose'>>

export interface Persistence {
  /** Saves everything pending right now; resolves when it is on disk (or failed). */
  flush(): Promise<void>
  /** Declares `data` as what is on disk (after loading). */
  markSaved(data: AppData): void
  stop(): void
}

let active: Persistence | null = null

/** Saves everything pending now. Safe to call when persistence is not running. */
export function flushNow(): Promise<void> {
  return active ? active.flush() : Promise.resolve()
}

/** Declares `data` as saved (used after reloading from disk). */
export function markSaved(data: AppData): void {
  active?.markSaved(data)
}

function setSaveState(saveState: SaveState): void {
  if (useAppStore.getState().saveState !== saveState) useAppStore.setState({ saveState })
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
  let running: Promise<void> | null = null

  const clearTimer = (): void => {
    if (timer !== undefined) clearTimeout(timer)
    timer = undefined
  }
  const schedule = (): void => {
    clearTimer()
    timer = setTimeout(() => void flush(), delayMs)
  }

  async function writeChanges(target: AppData): Promise<void> {
    setSaveState('saving')
    try {
      for (const name of DOC_NAMES) {
        if (target[name] === onDisk[name]) continue
        await api.saveDoc(name, target[name])
        onDisk = { ...onDisk, [name]: target[name] }
      }
      const years = new Set([...Object.keys(onDisk.days), ...Object.keys(target.days)])
      for (const year of years) {
        if (target.days[year] === onDisk.days[year]) continue
        const days: YearDays = target.days[year] ?? {}
        await api.saveDays(year, days)
        onDisk = { ...onDisk, days: { ...onDisk.days, [year]: days } }
      }
      // Every part now matches `target`; keeping its identity makes the next comparison cheap.
      onDisk = target
      if (getData() === target) setSaveState('saved')
      else {
        setSaveState('pending')
        schedule()
      }
    } catch (err) {
      console.error('[persistence] save failed', err)
      setSaveState('error')
    }
  }

  async function flush(): Promise<void> {
    clearTimer()
    while (running) await running
    const target = getData()
    if (target === onDisk) return
    running = writeChanges(target)
    try {
      await running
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
    setSaveState('pending')
    schedule()
  })

  const unsubscribeClose = api.onBeforeClose?.(() => flush())
  const onHidden = (): void => {
    if (document.visibilityState === 'hidden') void flush()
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
      unsubscribeClose?.()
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
