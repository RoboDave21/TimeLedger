import type { Hc } from '../../types'

/** Small formatters of the analysis text (hours with a dot, as the terminal output is English). */

/** 1234 -> "12.34", -22 -> "-0.22". */
export function h(hc: Hc): string {
  const abs = Math.abs(hc)
  return `${hc < 0 ? '-' : ''}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`
}

/** h() or "-" for a missing value. */
export function hOrDash(hc: Hc | null): string {
  return hc === null ? '-' : h(hc)
}

/** "a, b, c" or "none". */
export function list(items: readonly string[]): string {
  return items.length > 0 ? items.join(', ') : 'none'
}
