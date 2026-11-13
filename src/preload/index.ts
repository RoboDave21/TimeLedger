import { contextBridge, ipcRenderer } from 'electron'
import { API_METHODS, channelFor, type TimeLedgerApi } from '@shared/ipc'

/**
 * Preload script: exposes the TimeLedgerApi (src/shared/ipc.ts) to the UI as
 * `window.timeledger`. Every method simply forwards to the main process.
 */

const api = Object.fromEntries(
  API_METHODS.map((method) => [
    method,
    (...args: unknown[]) => ipcRenderer.invoke(channelFor(method), ...args)
  ])
) as unknown as TimeLedgerApi

contextBridge.exposeInMainWorld('timeledger', api)
