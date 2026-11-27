/**
 * The Content Security Policy of the app's page (docs/features/app-shell.md,
 * "Security"). The same text stands in the meta tag of `src/renderer/index.html`
 * (a test keeps them equal); the main process also sends it as a header with
 * every file the window loads (security.ts), so screen files from an update
 * package keep it even if their index.html had no meta tag.
 *
 * Scripts only from the app's own files, inline styles allowed (React style
 * props), images and fonts from the files or data: addresses, no plugins
 * (`object-src`), no <base> (`base-uri`), no form sending anywhere (`form-action`).
 */
export const APP_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self' data:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'"
].join('; ')
