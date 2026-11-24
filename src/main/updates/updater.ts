import { app } from 'electron'
import { join } from 'node:path'
import type { UpdateLayerState, UpdatePrefsPatch, UpdateState } from '@shared/types'
import { openAppSettings, type AppSettingsFile } from './appSettings'
import { checkInstaller, installerState, installNow, onInstallerState } from './installer'
import { fetchBuffer } from './netFetch'
import { checkScreen } from './screenCheck'
import { createScreenStore, type ScreenCandidate, type ScreenStore } from './screenStore'
import type { FetchBuffer } from './screenCheck'
import {
  ownProgram,
  ownProgramHash,
  REPO_API,
  TEST_FEED,
  updateKey,
  updatesEnabled
} from './updateConfig'
import { initUpdateLog, logUpdate } from './updateLog'
import { shortHash } from '@shared/updates'

/**
 * Updates, both layers (docs/features/updates.md): the state Settings > Updates
 * shows, "Check now", the one button that restarts or installs, the automatic
 * check at start. The installer is checked first: it brings newer screen files
 * itself. A restart never happens here directly: main closes the window first
 * (the normal save-on-close path), then `afterAllWindowsClosed` installs or
 * starts again.
 */

let settings: AppSettingsFile | null = null
let store: ScreenStore | null = null
let screen: UpdateLayerState = { status: 'idle', version: '' }
let running: ScreenCandidate | null = null
let checking: Promise<UpdateState> | null = null
let started = false
let pending: 'install' | 'relaunch' | null = null
let listener: (s: UpdateState) => void = () => undefined

const changed = (): void => listener(updateState())

/** Once, before the window opens: the log, the program's own settings, the package store. */
export function initUpdates(userDataDir: string): ScreenStore {
  initUpdateLog(userDataDir)
  settings = openAppSettings(userDataDir)
  store = createScreenStore({
    root: join(userDataDir, 'screen'),
    program: ownProgram(),
    // out/main/index.js -> out/renderer (inside app.asar in the installed program)
    bundledDir: join(__dirname, '..', 'renderer'),
    log: logUpdate
  })
  onInstallerState(changed)
  return store
}

export function onUpdateState(f: (s: UpdateState) => void): void {
  listener = f
}

export function updateState(): UpdateState {
  const s = settings?.get() ?? { autoCheck: true, lastCheck: 0 }
  return {
    enabled: updatesEnabled(),
    app: installerState(),
    screen,
    appVersion: app.getVersion(),
    screenVersion: running && !running.bundled ? running.version : '',
    checking: !!checking,
    lastCheck: s.lastCheck,
    autoCheck: s.autoCheck
  }
}

function setScreen(s: UpdateLayerState): void {
  screen = s
  changed()
}

/** The screen files that reported ready (screenLoader.ts). */
export function screenFilesReady(c: ScreenCandidate): void {
  running = c
  store?.ready(c, screen.status === 'downloading' ? screen.version : '')
  changed()
}

/** Downloads for both layers. The key never goes to the local test feed. */
const download: FetchBuffer = (url, accept) =>
  fetchBuffer(url, accept, TEST_FEED ? '' : updateKey())

async function checkScreenFiles(): Promise<void> {
  if (!store || !running) return
  if (!updatesEnabled()) return setScreen({ status: 'off', version: '' })
  if (screen.status === 'downloading' || screen.status === 'ready') return
  await checkScreen({
    repoApi: REPO_API,
    program: ownProgram(),
    running: running.version,
    store,
    fetch: download,
    log: logUpdate,
    onState: setScreen
  })
}

/** Looks for a newer version once; a second call while one runs gets that one. */
export function checkForUpdates(): Promise<UpdateState> {
  if (checking) return checking
  checking = (async () => {
    // Each layer on its own: a failing installer check must not stop the screen files.
    try {
      await checkInstaller(download)
    } catch (err) {
      logUpdate(err)
    }
    try {
      await checkScreenFiles()
    } catch (err) {
      logUpdate(err)
    }
    settings?.set({ lastCheck: Date.now() })
    checking = null
    changed()
    return updateState()
  })()
  changed() // now with `checking` set
  return checking
}

export function setUpdatePrefs(patch: UpdatePrefsPatch): UpdateState {
  if (typeof patch.autoCheck === 'boolean') settings?.set({ autoCheck: patch.autoCheck })
  changed()
  return updateState()
}

/** Once, after the first page reported ready (or the last fallback stayed). */
export function startUpdates(): void {
  if (started) return
  started = true
  const auto = settings?.get().autoCheck !== false
  const files = running ? running.version + (running.bundled ? ' (inside the program)' : '') : '?'
  logUpdate(
    `start: program ${app.getVersion()} (fingerprint ${shortHash(ownProgramHash())}), screen files ${files}` +
      (updatesEnabled() ? '' : ', updates not set up in this copy') +
      (auto ? '' : ', automatic check off')
  )
  if (auto && updatesEnabled()) void checkForUpdates()
}

/**
 * The one button: what happens once the window has closed. The installer
 * comes first (it brings newer screen files itself), else new screen files.
 * null = nothing is ready.
 */
export function requestRestart(): 'install' | 'relaunch' | null {
  if (installerState().status === 'ready') pending = 'install'
  else if (screen.status === 'ready') pending = 'relaunch'
  else pending = null
  if (pending)
    logUpdate(pending === 'install' ? 'install and restart' : 'restart for new screen files')
  return pending
}

/** Called when every window has closed; true = the app quits by itself (install or restart). */
export function afterAllWindowsClosed(): boolean {
  if (pending === 'install' && installNow()) return true
  if (pending === 'relaunch') app.relaunch()
  return false
}
