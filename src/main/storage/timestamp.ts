/**
 * Local-time timestamps for file and folder names ("2026-11-13_141502").
 * Sortable as plain strings, which backup pruning relies on.
 */

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

export function fileTimestamp(now: Date): string {
  const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
  const time = `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`
  return `${date}_${time}`
}

const TIMESTAMP_RE = /^(\d{4})-(\d{2})-(\d{2})_(\d{2})(\d{2})(\d{2})/

/** Parses the start of a name written by fileTimestamp; undefined if it does not match. */
export function parseFileTimestamp(name: string): Date | undefined {
  const m = TIMESTAMP_RE.exec(name)
  if (!m) return undefined
  const [, y, mo, d, h, mi, s] = m.map(Number)
  return new Date(y, mo - 1, d, h, mi, s)
}
