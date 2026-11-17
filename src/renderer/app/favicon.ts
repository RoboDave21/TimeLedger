// The app icon in its drawing for 16 px (see docs/DESIGN.md, "App icon").
import appIcon16 from '../../../build/icon-16.svg'

/**
 * Tab icon of the browser preview (npm run dev:web). The app window takes its icon
 * from build/icon.ico instead (src/main/window.ts, electron-builder.yml). Set from
 * code because a link in index.html cannot reach build/ in the dev server.
 */
export function applyFavicon(): void {
  const link = document.createElement('link')
  link.rel = 'icon'
  link.type = 'image/svg+xml'
  link.href = appIcon16
  document.head.append(link)
}
