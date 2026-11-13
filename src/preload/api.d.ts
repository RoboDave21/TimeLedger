import type { TimeLedgerApi } from '@shared/ipc'

declare global {
  interface Window {
    /** Bridge to the main process. Defined in src/preload/index.ts. */
    timeledger: TimeLedgerApi
  }
}

export {}
