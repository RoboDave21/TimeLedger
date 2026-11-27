import { contextBridge, ipcRenderer, webUtils } from 'electron'
import {
  API_METHODS,
  BEFORE_CLOSE_CHANNEL,
  BEFORE_CLOSE_DONE_CHANNEL,
  channelFor,
  DROP_CHANNELS,
  NAVIGATE_CHANNEL,
  SCREEN_READY_CHANNEL,
  UPDATE_STATE_CHANNEL,
  type DroppedFile,
  type NavigateDirection,
  type TimeLedgerApi
} from '@shared/ipc'
import type { CloseAnswer } from '@shared/saving'
import type { UpdateState } from '@shared/types'

/**
 * Preload script: exposes the TimeLedgerApi (src/shared/ipc.ts) to the UI as
 * `window.timeledger`. Request/response methods simply forward to the main
 * process; the events, the one-way "screen ready" and the dropped files are
 * wired by hand below.
 */

const invokeMethods = Object.fromEntries(
  API_METHODS.map((method) => [
    method,
    (...args: unknown[]) => ipcRenderer.invoke(channelFor(method), ...args)
  ])
)

// Save-on-close: main announces the close, we run every handler and answer.
// 'stay' when any handler says so (saving failed and the user keeps working);
// no handler (still loading, load error screen) or a failing one = 'close'.
const closeHandlers = new Set<() => Promise<CloseAnswer>>()
ipcRenderer.on(BEFORE_CLOSE_CHANNEL, () => {
  void Promise.allSettled([...closeHandlers].map((handler) => handler())).then((results) => {
    const stay = results.some((r) => r.status === 'fulfilled' && r.value === 'stay')
    ipcRenderer.send(BEFORE_CLOSE_DONE_CHANNEL, stay ? 'stay' : 'close')
  })
})

function onBeforeClose(handler: () => Promise<CloseAnswer>): () => void {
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

// Dropped files: only their paths on disk go to main, which checks and reads them.
// A file without a path (e.g. dragged out of a web page) arrives as "" and main refuses it.
function droppedPaths(files: DroppedFile[]): string[] {
  return files.map((file) => webUtils.getPathForFile(file as unknown as File))
}

const api = {
  ...invokeMethods,
  onBeforeClose,
  onNavigate,
  onUpdateState,
  reportScreenReady,
  openDroppedLegacyExcel: (file: DroppedFile) =>
    ipcRenderer.invoke(DROP_CHANNELS.legacyExcel, droppedPaths([file])),
  openDroppedSapStatement: (file: DroppedFile) =>
    ipcRenderer.invoke(DROP_CHANNELS.sapStatement, droppedPaths([file])),
  openDroppedSapStatements: (files: DroppedFile[]) =>
    ipcRenderer.invoke(DROP_CHANNELS.sapStatements, droppedPaths(files)),
  openDroppedTextFiles: (files: DroppedFile[]) =>
    ipcRenderer.invoke(DROP_CHANNELS.textFiles, droppedPaths(files))
} as unknown as TimeLedgerApi

contextBridge.exposeInMainWorld('timeledger', api)
