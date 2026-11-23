import { app } from 'electron'
import type { AppUpdater } from 'electron-updater'
import type { UpdateLayerState } from '@shared/types'
import { OWNER, REPO, updateKey } from './updateConfig'
import { logUpdate } from './updateLog'

/**
 * The installer layer (the whole program) through electron-updater: only
 * releases that change the program carry an installer, and those are marked
 * "latest" on GitHub, which is all electron-updater looks at. It downloads
 * quietly; "Later" means it installs by itself the next time the app closes.
 * Only in the installed program with a key; otherwise this layer is 'off'.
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
  const { autoUpdater } = await import('electron-updater')
  const u = autoUpdater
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

/** One check (one at a time; a ready installer waits for its restart). */
export async function checkInstaller(): Promise<UpdateLayerState> {
  const u = await get()
  if (!u || state.status === 'downloading' || state.status === 'ready') return state
  try {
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
