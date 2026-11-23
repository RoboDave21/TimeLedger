/**
 * Updates for the screens (docs/features/updates.md): the state as the main
 * process reports it (kept current by its event), "Check now", the automatic
 * check, the one restart button, and "these screen files started". In the
 * browser preview there are no updates; the state then says "not set up".
 */
import { create } from 'zustand'
import type { UpdateState } from '@shared/types'
import { storeApi } from './actions/dataActions'
import { flushNow } from './persistence'
import { useAppStore } from './store'

export const useUpdateStore = create<{ state: UpdateState | null }>()(() => ({ state: null }))

const setState = (state: UpdateState | null): void => {
  if (state) useUpdateStore.setState({ state })
}

let watching = false

/** Once at start: read the state and follow every change main reports. */
export function watchUpdates(): void {
  if (watching) return
  watching = true
  const api = storeApi()
  api.onUpdateState(setState)
  void api.getUpdateState().then(setState, () => undefined)
}

export function useUpdateState(): UpdateState | null {
  return useUpdateStore((s) => s.state)
}

let reported = false

/** The app has started (data loaded or the load error shown): main keeps these screen files. */
export function reportScreenReady(): void {
  if (reported) return
  reported = true
  storeApi().reportScreenReady()
}

export async function checkForUpdatesNow(): Promise<void> {
  setState(await storeApi().checkForUpdates())
}

export async function setAutoUpdateCheck(autoCheck: boolean): Promise<void> {
  setState(await storeApi().setUpdatePrefs({ autoCheck }))
}

/**
 * Restart (or install and restart) for a ready update. Pending changes are
 * saved first, exactly like closing does; when saving fails nothing restarts.
 */
export async function restartForUpdate(): Promise<'restarting' | 'saveFailed' | 'nothing'> {
  await flushNow()
  if (useAppStore.getState().saveState === 'error') return 'saveFailed'
  return (await storeApi().restartForUpdate()) ? 'restarting' : 'nothing'
}
