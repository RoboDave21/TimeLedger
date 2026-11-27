import { app, session, shell, type WebContents } from 'electron'
import { APP_CSP } from '@shared/csp'

/**
 * The window's locks against a page that does more than it should
 * (docs/features/app-shell.md, "Security"): links leave the app only as
 * https: addresses for the default browser, no new windows or embedded
 * views, no browser permissions (camera, notifications, clipboard API, ...:
 * the app needs none; the clipboard goes through IPC), the page's Content
 * Security Policy sent by main as well, and no DevTools in the installed program.
 */

/** Only https: addresses go to the PC's browser; everything else (file:, smb:, ms-*:, ...) is refused. */
export function isAllowedExternalUrl(url: string): boolean {
  try {
    return new URL(url).protocol === 'https:'
  } catch {
    return false
  }
}

/** Opens an https: address in the default browser; anything else is refused (and logged). */
export function openExternalSafely(url: string): void {
  if (isAllowedExternalUrl(url)) void shell.openExternal(url).catch(() => undefined)
  else console.warn('[security] refused to open', url.slice(0, 200))
}

/** New windows never open inside the app; an allowed link opens in the browser instead. */
export function lockWindowOpening(contents: WebContents): void {
  contents.setWindowOpenHandler(({ url }) => {
    openExternalSafely(url)
    return { action: 'deny' }
  })
  contents.on('will-attach-webview', (event) => event.preventDefault())
}

/** DevTools only in development (`npm run dev`, an unpacked `npx electron .`), never in the installed program. */
export function devToolsAllowed(): boolean {
  return !app.isPackaged
}

/**
 * Every permission request and check of the app's session is refused, and so
 * is access to USB / HID / serial devices; the CSP header. Call once, after app 'ready'.
 */
export function lockDownSession(): void {
  const s = session.defaultSession
  s.setPermissionRequestHandler((_contents, _permission, callback) => callback(false))
  s.setPermissionCheckHandler(() => false)
  s.setDevicePermissionHandler(() => false)
  // The CSP also as a header on every file the window loads (the app and the screen
  // packages are file: pages), so a screen package without the meta tag keeps it.
  // Not on the dev server's page (`npm run dev`): its meta tag applies there.
  s.webRequest.onHeadersReceived({ urls: ['file://*/*'] }, (details, callback) => {
    callback({
      responseHeaders: { ...details.responseHeaders, 'Content-Security-Policy': [APP_CSP] }
    })
  })
  // Every other web contents (none today) gets the same window lock.
  app.on('web-contents-created', (_event, contents) => lockWindowOpening(contents))
}
