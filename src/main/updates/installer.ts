import { app } from 'electron'
import type { AppUpdater } from 'electron-updater'
import type { UpdateLayerState } from '@shared/types'
import { decideInstaller } from './installerCheck'
import type { FetchBuffer } from './screenCheck'
import {
  OWNER,
  ownProgramHash,
  REPO,
  REPO_API,
  TEST_FEED,
  updateKey,
  updatesEnabled
} from './updateConfig'
import { logUpdate } from './updateLog'

/**
 * The installer layer (the whole program) through electron-updater. Every
 * release carries an installer and is marked "latest" on GitHub, which is all
 * electron-updater looks at. First the program's own fingerprint is compared
 * with the one of that release (installerCheck.ts): the same = no installer
 * download ("up to date"; only the screen files can be newer). Otherwise
 * electron-updater downloads quietly; "Later" means it installs by itself the
 * next time the app closes. electron-updater runs only in the installed program
 * with a key; otherwise this layer ends as 'off' (or 'none' when the fingerprint
 * says so, e.g. with the local test feed).
 */

let updater: AppUpdater | null = null
let state: UpdateLayerState = { status: 'idle', version: '' }
let listener: (s: UpdateLayerState) => void = () => undefined

function set(s: UpdateLayerState): void {
  state = s
  listener(s)
}

export function installerState(): UpdateLayerState {
  return state
}

export function onInstallerState(f: (s: UpdateLayerState) => void): void {
  listener = f
}

async function get(): Promise<AppUpdater | null> {
  if (updater) return updater
  const token = updateKey()
  if (!app.isPackaged || !token) {
    set({ status: 'off', version: '' })
    return null
  }
  // Node's ESM loader cannot see electron-updater's `autoUpdater` (a getter on
  // module.exports), so the named export is missing in the built app; the
  // default export (module.exports) has it. Release 0.2.0 failed on this.
  const mod = (await import('electron-updater')) as typeof import('electron-updater') & {
    default?: typeof import('electron-updater')
  }
  const u = mod.default?.autoUpdater ?? mod.autoUpdater
  if (!u) throw new Error('electron-updater has no autoUpdater')
  u.logger = { info: logUpdate, warn: logUpdate, error: logUpdate, debug: () => undefined }
  u.autoDownload = true
  u.autoInstallOnAppQuit = true
  // The partial download fails on private releases and only costs time.
  u.disableDifferentialDownload = true
  u.setFeedURL({ provider: 'github', owner: OWNER, repo: REPO, private: true, token })
  u.on('checking-for-update', () => set({ status: 'checking', version: '' }))
  u.on('update-not-available', () => set({ status: 'none', version: '' }))
  u.on('update-available', (info) => set({ status: 'downloading', version: info.version }))
  u.on('update-downloaded', (info) => set({ status: 'ready', version: info.version }))
  u.on('error', (err) => {
    set({ status: 'error', version: '' })
    logUpdate(err)
  })
  updater = u
  return u
}

/**
 * One check (one at a time; a ready installer waits for its restart). `fetch`
 * reads the release (with the key, never to the test feed).
 */
export async function checkInstaller(fetch: FetchBuffer): Promise<UpdateLayerState> {
  if (state.status === 'downloading' || state.status === 'ready') return state
  if (!updatesEnabled()) {
    set({ status: 'off', version: '' })
    return state
  }
  try {
    set({ status: 'checking', version: '' })
    const decision = await decideInstaller({ repoApi: REPO_API, ownHash: ownProgramHash(), fetch })
    logUpdate(`installer: ${decision.why}`)
    if (!decision.useInstaller) {
      set({ status: 'none', version: '' })
      return state
    }
    const u = await get()
    if (!u) {
      if (TEST_FEED)
        logUpdate('installer: not an installed copy (test feed), electron-updater does not run')
      return state
    }
    await u.checkForUpdates()
  } catch (err) {
    set({ status: 'error', version: '' })
    logUpdate(err)
  }
  return state
}

/** Installs quietly and starts the new version (all windows must be closed already). */
export function installNow(): boolean {
  if (!updater || state.status !== 'ready') return false
  updater.quitAndInstall(true, true)
  return true
}
