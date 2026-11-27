import { ipcMain, type BrowserWindow, type IpcMainEvent } from 'electron'
import { join } from 'node:path'
import { SCREEN_READY_CHANNEL } from '@shared/ipc'
import { isFileUrlInside } from './fileUrl'
import type { ScreenCandidate, ScreenStore } from './screenStore'
import { READY_MS } from './updateConfig'
import { logUpdate } from './updateLog'
import { screenFilesReady, startUpdates } from './updater'

/**
 * Which screen files start (docs/features/updates.md): each candidate in turn,
 * newest package first, the copy inside the program last. A page that does not
 * load, stops, has an uncaught error or does not report ready (the renderer's
 * `reportScreenReady`) within READY_MS is not used again and the next one loads.
 * The last fallback stays, whatever it does. Only what comes from the files
 * being tried counts (a page being replaced still sends its own errors for a moment).
 */

let win: BrowserWindow | null = null
let list: ScreenCandidate[] = []
let current: ScreenCandidate | null = null
let ok = false
let timer: ReturnType<typeof setTimeout> | undefined
let store: ScreenStore | null = null

/** An address inside the screen files being tried. */
function mine(url: string | undefined): boolean {
  return !!current && isFileUrlInside(url, current.dir)
}

/**
 * An address inside the screen files loaded now (the app's own page). The IPC
 * handlers answer only such a page (ipc/sender.ts).
 */
export function isLoadedScreenUrl(url: string | undefined): boolean {
  return mine(url)
}

function load(i: number): void {
  if (!win || win.isDestroyed() || !store) return
  current = list[i]
  ok = false
  store.trying(current)
  clearTimeout(timer)
  timer = setTimeout(() => fail(`no ready within ${READY_MS / 1000} s`), READY_MS)
  if (!current.bundled) logUpdate(`starting with screen files ${current.version}`)
  void win.loadFile(join(current.dir, 'index.html')).catch(() => undefined)
}

function fail(why: string): void {
  if (!current || ok || !store) return
  clearTimeout(timer)
  store.failed(current, why)
  if (current.bundled) {
    ok = true
    startUpdates()
    return
  }
  load(list.indexOf(current) + 1)
}

function onReady(event: IpcMainEvent): void {
  if (!win || win.isDestroyed() || event.sender !== win.webContents) return
  if (!current || ok || !mine(event.senderFrame?.url)) return
  ok = true
  clearTimeout(timer)
  screenFilesReady(current)
  startUpdates()
}

/**
 * Loads the screen files into the window. `usePackages` = updates are set up
 * in this copy (a key or the test feed); otherwise only the copy inside the
 * program runs, so a local build always shows its own files.
 */
export function loadScreenFiles(target: BrowserWindow, s: ScreenStore, usePackages: boolean): void {
  win = target
  store = s
  list = usePackages ? s.candidates() : [s.bundled()]
  const wc = target.webContents
  wc.on('did-fail-load', (_e, code, desc, url, isMainFrame) => {
    // -3: the load was replaced, not failed.
    if (isMainFrame && code !== -3 && mine(url)) fail(`the page did not load (${desc})`)
  })
  wc.on('render-process-gone', (_e, details) => fail(`the page stopped (${details.reason})`))
  wc.on('console-message', (e) => {
    if (e.level === 'error' && /^Uncaught/.test(e.message) && mine(e.sourceId))
      fail(e.message.slice(0, 300))
  })
  ipcMain.removeListener(SCREEN_READY_CHANNEL, onReady)
  ipcMain.on(SCREEN_READY_CHANNEL, onReady)
  load(0)
}
