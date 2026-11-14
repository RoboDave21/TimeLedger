import type { Hc, Minutes } from '../types'

/**
 * Helpers for `Hc` (hundredths of an hour): conversion from minutes, summing,
 * formatting for display and parsing user input. See docs/CONVENTIONS.md ("Units").
 */

/** Minutes -> Hc the way the time system does it: round(min * 100 / 60), half up. */
export function minutesToHc(min: Minutes): Hc {
  return Math.round((min * 100) / 60)
}

/** Hc -> floating point hours. Only for display/charts, never for storage or sums. */
export function hcToHours(hc: Hc): number {
  return hc / 100
}

export function sumHc(values: Hc[]): Hc {
  let total = 0
  for (const v of values) total += v
  return total
}

export interface FormatHcOptions {
  /** Number of decimals, default 2. */
  decimals?: 1 | 2
  /** Decimal separator, default '.'. */
  separator?: ',' | '.'
  /** Drop trailing zeros (850 -> "8.5", 700 -> "7"). */
  trimZeros?: boolean
  /** Prefix positive values with "+". */
  showPlus?: boolean
}

/** Formats Hc as hours: 850 -> "8.50". Works with integers only (no float drift). */
export function formatHc(hc: Hc, opts: FormatHcOptions = {}): string {
  const decimals = opts.decimals ?? 2
  const separator = opts.separator ?? '.'
  const abs = Math.abs(Math.round(hc))
  // Scaled value in units of the last shown decimal (half up on the absolute value).
  const scaled = decimals === 2 ? abs : Math.round(abs / 10)
  const base = decimals === 2 ? 100 : 10
  const whole = Math.floor(scaled / base)
  let frac = String(scaled % base).padStart(decimals, '0')
  if (opts.trimZeros) frac = frac.replace(/0+$/, '')
  const body = frac.length > 0 ? `${whole}${separator}${frac}` : String(whole)
  if (scaled === 0) return body
  if (hc < 0) return `-${body}`
  return opts.showPlus ? `+${body}` : body
}

/** Largest hours value an input accepts unless it says otherwise (24 h). */
export const MAX_HOURS_HC = 2400

/**
 * Parses hours typed by the user into Hc.
 * Accepts "8", "8,5", "8.5", ".5", "8:30" (h:mm). Returns null for empty,
 * invalid or more than `maxHc` (default 24 hours; a week total passes a higher
 * limit). More than 2 decimals are rounded half up.
 * Negative values ("-2,5", also with the typographic minus) are accepted only
 * with `allowNegative` (balances, corrections); `maxHc` then limits the
 * absolute value. A leading "+" is always accepted.
 */
export function parseHoursInput(
  text: string,
  maxHc: Hc = MAX_HOURS_HC,
  allowNegative = false
): Hc | null {
  let t = text.trim()
  if (t === '') return null
  const sign = /^[-−]/.test(t) ? -1 : 1
  if (sign < 0 && !allowNegative) return null
  if (/^[-+−]/.test(t)) t = t.slice(1).trim()
  const hc = parseUnsignedHours(t, maxHc)
  return hc === null ? null : hc === 0 ? 0 : sign * hc
}

function parseUnsignedHours(t: string, maxHc: Hc): Hc | null {
  if (t === '') return null

  const hm = /^(\d{1,3}):(\d{2})$/.exec(t)
  if (hm) {
    const minutes = Number(hm[2])
    if (minutes > 59) return null
    const hc = minutesToHc(Number(hm[1]) * 60 + minutes)
    return hc <= maxHc ? hc : null
  }

  const dec = /^(\d*)(?:[.,](\d*))?$/.exec(t)
  if (!dec) return null
  const intPart = dec[1] ?? ''
  const fracPart = dec[2] ?? ''
  if (intPart === '' && fracPart === '') return null
  const padded = (fracPart + '000').slice(0, 3)
  let hc = Number(intPart || '0') * 100 + Number(padded.slice(0, 2))
  if (Number(padded[2]) >= 5) hc += 1
  return hc <= maxHc ? hc : null
}
