import { addDays } from '../../calendar/dates'
import { mondayOfIsoWeek } from '../../calendar/isoWeek'
import { periodInText, periodKey, validWeek } from './period'
import type { SapPeriod, SapPeriodGuess } from './types'

/**
 * What the file name of an SAP bookings export says: the period it was
 * booked for and the SAP document number (Belegnummer) at its end -
 * "SAP_gebuchte_Stunden_2022-08_KW34_123456789.txt" is calendar week 34 of
 * 2022, document 123456789; "..._2024-10_123456901.txt" is October 2024.
 * The suggestion (`guessPeriod`) takes the file name first, else the period
 * most booking texts name; when both name a calendar week and disagree, the
 * booking texts win (the name is kept in `nameSaid` for the hint).
 */

/** "2022-08_KW34": the month a week was filed under, then its week number. */
const MONTH_THEN_WEEK = /(?<!\d)(\d{4})[-_.](\d{1,2})[-_.\s]*KW\s*(\d{1,2})(?!\d)/i
/** The document number: 6 to 12 digits after the last "_" at the end of the name. */
const DOCUMENT_NO = /_(\d{6,12})$/

function withoutExtension(file: string): string {
  return file.replace(/\.[A-Za-z0-9]{1,4}$/, '')
}

/** An 8-digit date ("20260930") is not a document number. */
function looksLikeDate(digits: string): boolean {
  if (digits.length !== 8 || !/^(19|20)/.test(digits)) return false
  const month = +digits.slice(4, 6)
  const day = +digits.slice(6, 8)
  return month >= 1 && month <= 12 && day >= 1 && day <= 31
}

/** The SAP document number at the end of a file name, or undefined. */
export function documentNoOf(file: string): string | undefined {
  const m = DOCUMENT_NO.exec(withoutExtension(file.trim()))
  return m && !looksLikeDate(m[1]) ? m[1] : undefined
}

/**
 * The ISO year of week `week` filed under `year`-`month`: the year whose week
 * touches that month (KW 1 filed under December is next year's, KW 52 / 53
 * filed under January last year's). null when no such week exists.
 */
export function weekYearNear(year: number, month: number, week: number): number | null {
  for (const y of [year, year - 1, year + 1]) {
    if (!validWeek(y, week)) continue
    const monday = mondayOfIsoWeek(y, week)
    const sunday = addDays(monday, 6)
    const first = `${year}-${String(month).padStart(2, '0')}`
    if (monday.slice(0, 7) === first || sunday.slice(0, 7) === first) return y
  }
  return validWeek(year, week) ? year : null
}

/** The period a file name names (without its extension and document number), or null. */
export function periodInFileName(file: string): SapPeriod | null {
  let name = withoutExtension(file.trim())
  if (documentNoOf(file)) name = name.replace(DOCUMENT_NO, '')
  const m = MONTH_THEN_WEEK.exec(name)
  if (m && +m[2] >= 1 && +m[2] <= 12) {
    const year = weekYearNear(+m[1], +m[2], +m[3])
    if (year !== null) return { kind: 'week', year, week: +m[3] }
  }
  return periodInText(name)
}

/** The period most booking texts name (ties: the first one seen), or null. */
function periodOfTexts(texts: readonly string[]): SapPeriod | null {
  const counts = new Map<string, { period: SapPeriod; count: number }>()
  for (const text of texts) {
    const period = periodInText(text)
    if (!period) continue
    const key = periodKey(period)
    const entry = counts.get(key) ?? { period, count: 0 }
    entry.count++
    counts.set(key, entry)
  }
  let best: { period: SapPeriod; count: number } | undefined
  for (const entry of counts.values()) if (!best || entry.count > best.count) best = entry
  return best?.period ?? null
}

/** The suggestion: the file name first, else the booking texts (their week wins over the name's). */
export function guessPeriod(file: string, texts: readonly string[]): SapPeriodGuess | null {
  const fromName = periodInFileName(file)
  const fromTexts = periodOfTexts(texts)
  if (
    fromName?.kind === 'week' &&
    fromTexts?.kind === 'week' &&
    periodKey(fromName) !== periodKey(fromTexts)
  )
    return { period: fromTexts, source: 'text', nameSaid: fromName }
  if (fromName) return { period: fromName, source: 'fileName' }
  return fromTexts ? { period: fromTexts, source: 'text' } : null
}
