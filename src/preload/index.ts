import { contextBridge, ipcRenderer } from 'electron'
import {
  API_METHODS,
  BEFORE_CLOSE_CHANNEL,
  BEFORE_CLOSE_DONE_CHANNEL,
  channelFor,
  type TimeLedgerApi
} from '@shared/ipc'

/**
 * Preload script: exposes the TimeLedgerApi (src/shared/ipc.ts) to the UI as
 * `window.timeledger`. Request/response methods simply forward to the main
 * process; the before-close event is wired by hand below.
 */

const invokeMethods = Object.fromEntries(
  API_METHODS.map((method) => [
    method,
    (...args: unknown[]) => ipcRenderer.invoke(channelFor(method), ...args)
  ])
)

// Save-on-close: main announces the close, we run every handler, then acknowledge.
const closeHandlers = new Set<() => Promise<void>>()
ipcRenderer.on(BEFORE_CLOSE_CHANNEL, () => {
  void Promise.allSettled([...closeHandlers].map((handler) => handler())).then(() =>
    ipcRenderer.send(BEFORE_CLOSE_DONE_CHANNEL)
  )
})

function onBeforeClose(handler: () => Promise<void>): () => void {
  closeHandlers.add(handler)
  return () => {
    closeHandlers.delete(handler)
  }
}

const api = { ...invokeMethods, onBeforeClose } as unknown as TimeLedgerApi

contextBridge.exposeInMainWorld('timeledger', api)
