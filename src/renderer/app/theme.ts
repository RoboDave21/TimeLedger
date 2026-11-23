import { useEffect } from 'react'
import type { UiSettings } from '@shared/types'
import { setWindowControlsColors } from '@renderer/data'

/**
 * Applies the colour theme: sets <html data-theme="light|dark">, which switches
 * the token values in ui/styles/tokens.css. 'system' follows the Windows setting
 * live. The last preference is cached in localStorage so main.tsx can apply it
 * before the first paint (settings arrive later, after the data has loaded).
 * The desktop window's native minimise / maximise / close buttons sit on the
 * top bar, so their colours are sent to the main process with every change.
 */

export type ThemePreference = UiSettings['theme']

const STORAGE_KEY = 'timeledger.theme'
const DARK_QUERY = '(prefers-color-scheme: dark)'

function isPreference(v: unknown): v is ThemePreference {
  return v === 'system' || v === 'light' || v === 'dark'
}

export function readCachedTheme(): ThemePreference {
  try {
    const v = localStorage.getItem(STORAGE_KEY)
    return isPreference(v) ? v : 'system'
  } catch {
    return 'system'
  }
}

export function resolveTheme(pref: ThemePreference): 'light' | 'dark' {
  if (pref !== 'system') return pref
  return window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light'
}

export function applyTheme(pref: ThemePreference): void {
  document.documentElement.dataset.theme = resolveTheme(pref)
  syncWindowControls(pref)
  try {
    localStorage.setItem(STORAGE_KEY, pref)
  } catch {
    // Storage may be unavailable; the theme still applies for this session.
  }
}

/**
 * Window controls: top bar background and text colour of the theme just applied,
 * plus the preference itself (Windows' hover shade of minimise / maximise follows it).
 */
function syncWindowControls(theme: ThemePreference): void {
  const style = getComputedStyle(document.documentElement)
  const color = style.getPropertyValue('--color-surface').trim()
  const symbolColor = style.getPropertyValue('--color-text').trim()
  // Best effort: a failure only leaves the buttons in the previous colours.
  setWindowControlsColors({ color, symbolColor, theme }).catch(() => undefined)
}

/** Keeps the document theme in sync with `pref` (null = not loaded yet, keep the cached one). */
export function useApplyTheme(pref: ThemePreference | null): void {
  useEffect(() => {
    if (pref === null) return
    applyTheme(pref)
    if (pref !== 'system') return
    const media = window.matchMedia(DARK_QUERY)
    const onChange = (): void => applyTheme('system')
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [pref])
}

/** Next preference for the sidebar toggle: system -> light -> dark -> system. */
export function nextTheme(pref: ThemePreference): ThemePreference {
  return pref === 'system' ? 'light' : pref === 'light' ? 'dark' : 'system'
}
