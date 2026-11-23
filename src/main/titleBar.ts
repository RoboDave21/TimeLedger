import { nativeTheme, type BrowserWindow, type TitleBarOverlay } from 'electron'
import type { WindowControlsColors } from '@shared/ipc'

/**
 * The window has no native title bar: the app's own top bar is the title bar and
 * Windows draws minimise / maximise / close on top of its right end (the "title
 * bar overlay"). Snap, snap layouts and double-click-to-maximise stay native.
 * The renderer sends the overlay colours whenever the theme changes
 * (src/renderer/app/theme.ts); see docs/features/app-shell.md.
 *
 * Hover shade: Electron tints a hovered minimise / maximise button with black or
 * white at ~13 %, chosen from Chromium's own light/dark frame colour (which follows
 * nativeTheme), not from the overlay colours. With the app in Light and Windows in
 * Dark the tint was white on a white bar, so invisible. nativeTheme.themeSource
 * therefore follows the app's theme preference.
 */

/** Top bar height (--topbar-h, 52px) minus its bottom hairline, which stays visible. */
export const TITLE_BAR_HEIGHT = 51

/** First colours, before the UI has sent the theme's (--color-surface / --color-text). */
function initialColors(): Omit<WindowControlsColors, 'theme'> {
  return nativeTheme.shouldUseDarkColors
    ? { color: '#171c21', symbolColor: '#e3e8ed' }
    : { color: '#ffffff', symbolColor: '#17202a' }
}

export function initialTitleBarOverlay(): TitleBarOverlay {
  return { ...initialColors(), height: TITLE_BAR_HEIGHT }
}

const HEX_COLOR = /^#[0-9a-f]{3,8}$/i
const THEMES: readonly WindowControlsColors['theme'][] = ['system', 'light', 'dark']

/** Checks the values from the renderer; throws on anything but "#rrggbb"-style colours and a known theme. */
export function expectWindowControlsColors(value: unknown): WindowControlsColors {
  const v = value as Partial<WindowControlsColors> | null
  if (
    typeof v?.color !== 'string' ||
    typeof v.symbolColor !== 'string' ||
    !HEX_COLOR.test(v.color) ||
    !HEX_COLOR.test(v.symbolColor) ||
    !THEMES.includes(v.theme as WindowControlsColors['theme'])
  ) {
    throw new TypeError('Window control colours must be hex colours with a known theme.')
  }
  return {
    color: v.color,
    symbolColor: v.symbolColor,
    theme: v.theme as WindowControlsColors['theme']
  }
}

export function applyWindowControlsColors(win: BrowserWindow, colors: WindowControlsColors): void {
  // The page's CSS sets its own color-scheme per theme, so this only changes
  // native parts: the buttons' hover shade (see the note at the top) and menus.
  if (nativeTheme.themeSource !== colors.theme) nativeTheme.themeSource = colors.theme
  win.setTitleBarOverlay({
    color: colors.color,
    symbolColor: colors.symbolColor,
    height: TITLE_BAR_HEIGHT
  })
}
