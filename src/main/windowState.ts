import { screen, type BrowserWindow, type Rectangle } from 'electron'
import { join } from 'node:path'
import { readJson, writeJsonAtomic } from './storage/jsonFile'
import { isPlainObject } from './storage/normalize'

/**
 * Remembers window size, position and maximized state in
 * <userData>/window-state.json between runs.
 */

export interface WindowState {
  width: number
  height: number
  x?: number
  y?: number
  maximized: boolean
}

const DEFAULT_STATE: WindowState = { width: 1440, height: 900, maximized: false }

function stateFile(userDataDir: string): string {
  return join(userDataDir, 'window-state.json')
}

function isNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v)
}

/** Saved state, or defaults. A position that is no longer on any screen is dropped. */
export async function loadWindowState(userDataDir: string): Promise<WindowState> {
  const raw = await readJson(stateFile(userDataDir))
  if (!isPlainObject(raw) || !isNumber(raw.width) || !isNumber(raw.height)) return DEFAULT_STATE
  const state: WindowState = {
    width: raw.width,
    height: raw.height,
    maximized: raw.maximized === true
  }
  if (isNumber(raw.x) && isNumber(raw.y)) {
    const bounds: Rectangle = { x: raw.x, y: raw.y, width: raw.width, height: raw.height }
    if (isVisible(bounds)) {
      state.x = raw.x
      state.y = raw.y
    }
  }
  return state
}

/** At least 100x50 px of the window's top area must be on some display. */
function isVisible(b: Rectangle): boolean {
  return screen.getAllDisplays().some(({ workArea: w }) => {
    const overlapX = Math.min(b.x + b.width, w.x + w.width) - Math.max(b.x, w.x)
    const overlapY = Math.min(b.y + 50, w.y + w.height) - Math.max(b.y, w.y)
    return overlapX >= 100 && overlapY >= 50
  })
}

export async function saveWindowState(userDataDir: string, win: BrowserWindow): Promise<void> {
  // Normal bounds = size before maximizing, so un-maximizing next time restores it.
  const b = win.getNormalBounds()
  const state: WindowState = {
    x: b.x,
    y: b.y,
    width: b.width,
    height: b.height,
    maximized: win.isMaximized()
  }
  await writeJsonAtomic(stateFile(userDataDir), state)
}
