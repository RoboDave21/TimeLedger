/**
 * What happens when the window is about to close (docs/features/data-storage.md
 * "Save on close"): the input being typed in is committed first, then
 * everything is saved. Saved -> the window closes. Saving takes longer than a
 * moment -> "Still saving..." (with Close anyway). Saving failed -> the window
 * stays open and asks: Retry / Save a rescue copy... / Close anyway / keep
 * working. The dialog is `app/CloseGuardDialog.tsx`; main waits for the answer.
 */
import { create } from 'zustand'
import type { TimeLedgerApi } from '@shared/ipc'
import type { CloseAnswer } from '@shared/saving'
import { flushNow } from './persistence'
import { getData, useAppStore } from './store'

export type ClosePhase = 'idle' | 'saving' | 'failed'

interface CloseGuardState {
  phase: ClosePhase
  /** A button's action is running (retry, rescue copy). */
  busy: boolean
  /** Where the rescue copy was written, once it was. */
  rescuedTo: string | null
}

export const useCloseGuard = create<CloseGuardState>()(() => ({
  phase: 'idle',
  busy: false,
  rescuedTo: null
}))

/** After this long without the save finishing, the window says "Still saving...". */
export const SLOW_CLOSE_MS = 3000

let answer: ((a: CloseAnswer) => void) | null = null
let api: Pick<TimeLedgerApi, 'exportBackupFile'> | null = null

/**
 * Commits what is being typed in: the day note and the grid cells keep a
 * draft and write it on blur, so leaving the field first saves it too.
 */
export function commitFocusedInput(): void {
  if (typeof document === 'undefined') return
  const el = document.activeElement
  if (el instanceof HTMLElement && el !== document.body) el.blur()
}

function finish(a: CloseAnswer): void {
  const resolve = answer
  answer = null
  useCloseGuard.setState({ phase: 'idle', busy: false, rescuedTo: null })
  resolve?.(a)
}

/** The before-close handler: 'close' when everything is saved, otherwise the user decides. */
export function onWindowClosing(): Promise<CloseAnswer> {
  // Still answering an earlier close (dialog open): leave that one to the dialog.
  if (answer) return Promise.resolve('stay')
  commitFocusedInput()
  return new Promise((resolve) => {
    answer = resolve
    const slow = setTimeout(() => {
      if (answer) useCloseGuard.setState({ phase: 'saving' })
    }, SLOW_CLOSE_MS)
    // A tick first, so the state changes of the blur are in the store.
    void Promise.resolve()
      .then(() => flushNow())
      .then((ok) => {
        clearTimeout(slow)
        if (!answer) return // "Close anyway" was chosen while it was still saving.
        if (ok) finish('close')
        else useCloseGuard.setState({ phase: 'failed', busy: false })
      })
  })
}

/** Retry saving; closes when it worked. With a conflict, "keep my version" (overwrite). */
export async function closeRetry(): Promise<void> {
  useCloseGuard.setState({ busy: true })
  const overwrite = useAppStore.getState().saveState === 'conflict'
  const ok = await flushNow({ overwrite })
  if (ok) finish('close')
  else useCloseGuard.setState({ busy: false })
}

/** Writes everything in memory (saved or not) into one file the user picks. */
export async function closeRescue(fileName: string): Promise<void> {
  if (!api) return
  useCloseGuard.setState({ busy: true })
  try {
    const path = await api.exportBackupFile(getData(), fileName)
    useCloseGuard.setState(path ? { rescuedTo: path } : {})
  } finally {
    useCloseGuard.setState({ busy: false })
  }
}

export const closeAnyway = (): void => finish('close')
export const keepWorking = (): void => finish('stay')

/** Starts answering the window's close (after the data loaded). Returns the stop function. */
export function watchWindowClose(
  useApi: Pick<TimeLedgerApi, 'onBeforeClose' | 'exportBackupFile'>
): () => void {
  api = useApi
  const stop = useApi.onBeforeClose(onWindowClosing)
  return () => {
    stop()
    if (answer) finish('close')
    api = null
  }
}
