import type { TimeLedgerApi } from '@shared/ipc'
import { createBrowserApi } from './browserApi'

/**
 * Access to the main process. In the Electron app this is `window.timeledger`
 * (from the preload). In the browser preview (`npm run dev:web`) there is no
 * main process, so an in-memory fallback with demo data is used instead.
 * Only the data layer calls this; components use store actions.
 */

let fallback: TimeLedgerApi | null = null

export function getApi(): TimeLedgerApi {
  if (typeof window !== 'undefined' && window.timeledger) return window.timeledger
  fallback ??= createBrowserApi()
  return fallback
}

/** True when running in the browser preview instead of the desktop app. */
export function isBrowserPreview(): boolean {
  return typeof window === 'undefined' || !window.timeledger
}
