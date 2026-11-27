/**
 * The rules of the update downloader (netFetch.ts), pure so they are tested
 * without Electron: which addresses may be fetched, where a redirect leads,
 * who gets the read-only key, how big an answer may be.
 */

/** The largest answer accepted (release list, screen.json, the screen zip: about 1 MB today). */
export const MAX_DOWNLOAD_BYTES = 32 * 1024 * 1024

/** The only host that gets the key: GitHub's API. Files come from its storage hosts without it. */
const KEY_HOST = 'api.github.com'

function parse(url: string, base?: string): URL | null {
  try {
    return new URL(url, base)
  } catch {
    return null
  }
}

/**
 * An address that may be fetched: https: only - plain http: only to the local
 * test feed (`testFeed`, e.g. http://127.0.0.1:<port>, never in an installed copy).
 */
export function isAllowedDownloadUrl(url: string, testFeed: string): boolean {
  const u = parse(url)
  if (!u) return false
  if (u.protocol === 'https:') return true
  const feed = testFeed ? parse(testFeed) : null
  return u.protocol === 'http:' && !!feed && u.origin === feed.origin
}

/**
 * Where a redirect leads: `location` resolved against the address that sent it
 * (a company proxy or a hotel login page may answer with "/login"). null when
 * it is not an address or not one that may be fetched.
 */
export function redirectTarget(from: string, location: string, testFeed: string): string | null {
  const u = parse(location, from)
  if (!u) return null
  return isAllowedDownloadUrl(u.href, testFeed) ? u.href : null
}

/** The key goes only to https://api.github.com, never to a storage host, a proxy's page or the test feed. */
export function keyAllowedFor(url: string): boolean {
  const u = parse(url)
  return !!u && u.protocol === 'https:' && u.hostname === KEY_HOST && u.port === ''
}

/** A Content-Length header above the limit ends the download before it starts. */
export function tooLarge(contentLength: string | string[] | undefined, max: number): boolean {
  const raw = Array.isArray(contentLength) ? contentLength[0] : contentLength
  if (!raw) return false
  const n = Number(raw)
  return Number.isFinite(n) && n > max
}
