import { contextBridge, ipcRenderer } from 'electron'
import {
  API_METHODS,
  BEFORE_CLOSE_CHANNEL,
  BEFORE_CLOSE_DONE_CHANNEL,
  channelFor,
  NAVIGATE_CHANNEL,
  SCREEN_READY_CHANNEL,
  UPDATE_STATE_CHANNEL,
  type NavigateDirection,
  type TimeLedgerApi
} from '@shared/ipc'
import type { UpdateState } from '@shared/types'

/**
 * Preload script: exposes the TimeLedgerApi (src/shared/ipc.ts) to the UI as
 * `window.timeledger`. Request/response methods simply forward to the main
 * process; the events and the one-way "screen ready" are wired by hand below.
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

// Mouse back / forward buttons on the window (main forwards Windows' app-command).
const navigateHandlers = new Set<(direction: NavigateDirection) => void>()
ipcRenderer.on(NAVIGATE_CHANNEL, (_event, direction: unknown) => {
  if (direction !== 'back' && direction !== 'forward') return
  for (const handler of navigateHandlers) handler(direction)
})

function onNavigate(handler: (direction: NavigateDirection) => void): () => void {
  navigateHandlers.add(handler)
  return () => {
    navigateHandlers.delete(handler)
  }
}

// Updates: the state as main sends it, and "these screen files started".
const updateHandlers = new Set<(state: UpdateState) => void>()
ipcRenderer.on(UPDATE_STATE_CHANNEL, (_event, state: UpdateState) => {
  for (const handler of updateHandlers) handler(state)
})

function onUpdateState(handler: (state: UpdateState) => void): () => void {
  updateHandlers.add(handler)
  return () => {
    updateHandlers.delete(handler)
  }
}

function reportScreenReady(): void {
  ipcRenderer.send(SCREEN_READY_CHANNEL)
}

const api = {
  ...invokeMethods,
  onBeforeClose,
  onNavigate,
  onUpdateState,
  reportScreenReady
} as unknown as TimeLedgerApi

contextBridge.exposeInMainWorld('timeledger', api)
