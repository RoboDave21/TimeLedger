import { nativeTheme, type BrowserWindow, type TitleBarOverlay } from 'electron'
import type { WindowControlsColors } from '@shared/ipc'

/**
 * The window has no native title bar: the app's own top bar is the title bar and
 * Windows draws minimise / maximise / close on top of its right end (the "title
 * bar overlay"). Snap, snap layouts and double-click-to-maximise stay native.
 * The renderer sends the overlay colours whenever the theme changes
 * (src/renderer/app/theme.ts); see docs/features/app-shell.md.
 */

/** Top bar height (--topbar-h, 52px) minus its bottom hairline, which stays visible. */
export const TITLE_BAR_HEIGHT = 51

/** First colours, before the UI has sent the theme's (--color-surface / --color-text). */
function initialColors(): WindowControlsColors {
  return nativeTheme.shouldUseDarkColors
    ? { color: '#171c21', symbolColor: '#e3e8ed' }
    : { color: '#ffffff', symbolColor: '#17202a' }
}

export function initialTitleBarOverlay(): TitleBarOverlay {
  return { ...initialColors(), height: TITLE_BAR_HEIGHT }
}

const HEX_COLOR = /^#[0-9a-f]{3,8}$/i

/** Checks the colours from the renderer; throws on anything but "#rrggbb"-style values. */
export function expectWindowControlsColors(value: unknown): WindowControlsColors {
  const v = value as Partial<WindowControlsColors> | null
  if (
    typeof v?.color !== 'string' ||
    typeof v.symbolColor !== 'string' ||
    !HEX_COLOR.test(v.color) ||
    !HEX_COLOR.test(v.symbolColor)
  ) {
    throw new TypeError('Window control colours must be hex colours.')
  }
  return { color: v.color, symbolColor: v.symbolColor }
}

export function applyWindowControlsColors(win: BrowserWindow, colors: WindowControlsColors): void {
  win.setTitleBarOverlay({ ...colors, height: TITLE_BAR_HEIGHT })
}
