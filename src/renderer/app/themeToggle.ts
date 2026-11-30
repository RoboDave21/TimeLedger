/**
 * Pure rules of the theme switch (no React, no browser APIs, so they can be tested).
 * The preference may be 'system' (follow Windows); what the screen shows is always
 * light or dark. The sidebar button flips what is shown, so every click is visible.
 */
import type { UiSettings } from '@shared/types'

export type ThemePreference = UiSettings['theme']
export type ShownTheme = 'light' | 'dark'

/** The theme on screen for a preference; `systemIsDark` is Windows' current setting. */
export function shownTheme(pref: ThemePreference, systemIsDark: boolean): ShownTheme {
  if (pref !== 'system') return pref
  return systemIsDark ? 'dark' : 'light'
}

/**
 * The preference one click on the sidebar button sets: the opposite of what is shown.
 * From 'system' this leaves "follow Windows" (Settings > Appearance turns it back on).
 */
export function toggledTheme(pref: ThemePreference, systemIsDark: boolean): ShownTheme {
  return shownTheme(pref, systemIsDark) === 'dark' ? 'light' : 'dark'
}
