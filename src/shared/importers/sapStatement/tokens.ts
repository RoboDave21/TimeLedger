import { isValidIsoDate, toIsoDate } from '../../calendar/dates'
import type {
  ClockMinutes,
  Hc,
  IntervalKind,
  IsoDate,
  StatementLabelKind,
  StatementWholeDay
} from '../../types'
import { isHolidayShortName } from './dayLabels'

/**
 * Small readers for the pieces of the SAP time statement: numbers ("0,33-"),
 * dates ("01.11.2026"), clock times ("07:40"), tokens with their column
 * position, and what a label ("Homeoffice", "Urlaub") means.
 */

/** "8,50", "0,33-", "-1,25", "1.234,50"; a dot as decimal mark is accepted too ("8.50"). */
const NUMBER_RE = /^(-)?(\d{1,3}(?:\.\d{3})+|\d+)[,.](\d{2})(-)?$/
const COMMA_NUMBER_RE = /^(-)?(\d{1,3}(?:\.\d{3})+|\d+),(\d{2})(-)?$/
const DATE_RE = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/
const CLOCK_RE = /^(\d{1,2}):(\d{2})$/

export function isSapNumber(token: string): boolean {
  return COMMA_NUMBER_RE.test(token) || NUMBER_RE.test(token)
}

/** Hours as printed -> Hc. A trailing (or leading) minus is negative. null = not a number. */
export function parseSapHc(token: string): Hc | null {
  const m = COMMA_NUMBER_RE.exec(token) ?? NUMBER_RE.exec(token)
  if (!m) return null
  const whole = Number((m[2] ?? '').replace(/\./g, ''))
  const hc = whole * 100 + Number(m[3])
  return m[1] || m[4] ? -hc : hc
}

export function parseSapDate(token: string): IsoDate | null {
  const m = DATE_RE.exec(token)
  if (!m) return null
  const date = toIsoDate(Number(m[3]), Number(m[2]), Number(m[1]))
  return isValidIsoDate(date) ? date : null
}

export function isClockToken(token: string): boolean {
  return CLOCK_RE.test(token)
}

/** "07:40" -> 460; "24:00" is accepted as the end of the day (1440). */
export function parseSapClock(token: string): ClockMinutes | null {
  const m = CLOCK_RE.exec(token)
  if (!m) return null
  const h = Number(m[1])
  const min = Number(m[2])
  if (h === 24 && min === 0) return 1440
  return h <= 23 && min <= 59 ? h * 60 + min : null
}

/** A word of a line with its position (start and end column, end exclusive). */
export interface Token {
  text: string
  start: number
  end: number
}

export function tokenize(line: string): Token[] {
  const out: Token[] = []
  for (const m of line.matchAll(/\S+/g)) {
    out.push({ text: m[0], start: m.index, end: m.index + m[0].length })
  }
  return out
}

/** Right edge of a number without its trailing minus (numbers are right-aligned). */
export function numberRightEdge(token: Token): number {
  return token.text.endsWith('-') ? token.end - 1 : token.end
}

/** Weekday abbreviations the "Text" column shows for a plain office stamping. */
const WEEKDAY_LABELS = /^(mo|di|mi|do|fr|sa|so|tu|we|th|su)\.?$/i

/**
 * Kind of a stamping from its label. A weekday abbreviation or an empty
 * label is plain office work; null = a label the app does not know.
 * The column is 10 characters wide, so labels are often cut ("Zeitausgle").
 * Business trip, passive travel time and training (`labelKindOf`) are interval
 * kinds of the same name.
 */
export function stampingKind(label: string): IntervalKind | null {
  const text = label.trim()
  if (text === '' || WEEKDAY_LABELS.test(text)) return 'office'
  if (/^home\s*office|^homeoff|^telearb/i.test(text)) return 'homeoffice'
  const away = labelKindOf(text)
  if (away) return away
  if (/^arzt|^beh[oö]rd|^doctor/i.test(text)) return 'paidAbsence'
  if (/^zeitausgl|^gleitz|^glz\b/i.test(text)) return 'flextime'
  // Part of a day as vacation / sick leave ("12:00-16:15 Urlaub").
  if (/^urlaub/i.test(text)) return 'vacation'
  if (/^krank/i.test(text)) return 'sick'
  return null
}

/** A recognised label beyond the interval kinds; null = none of them. */
export function labelKindOf(label: string): StatementLabelKind | null {
  const text = label.trim()
  // "Dienstreis" (cut "Dienstreise") or "DR" (upper case only: not "Dr." of a doctor).
  if (/^dienstr/i.test(text) || /^DR\b/.test(text)) return 'businessTrip'
  if (/^passive?\s*r/i.test(text)) return 'passiveTravel'
  if (/^seminar|^schulung/i.test(text)) return 'training'
  return null
}

/** "... MA nicht anwesend": a public holiday or a short-time work day. */
export function isNotPresentLabel(label: string): boolean {
  return /nicht\s+anwesend/i.test(label)
}

/** A weekend line "Sa", "So FREI", "FREI": a free day, not an absence. */
const FREE_DAY = /^((mo|di|mi|do|fr|sa|so)\.?\s+)?frei$/i
/** Short-time work starts with a weekday ("Do  MA nicht anwesend"), a holiday with its name ("Nat.MA"). */
const WEEKDAY_FIRST = /^(mo|di|mi|do|fr|sa|so)\.?\s+ma\s+nicht/i

/** The figures that tell a holiday (target credited) from short-time work (nothing credited). */
export interface WholeDayFigures {
  targetHc: Hc | null
  creditedHc: Hc | null
}

/**
 * Holiday or short-time work: both are "... MA nicht anwesend". The figures
 * decide when they are clear (target credited = holiday, nothing credited =
 * short-time work); otherwise the label (a weekday first = short-time work).
 */
function notPresentKind(label: string, figures?: WholeDayFigures): 'holiday' | 'shortTime' {
  const target = figures?.targetHc ?? 0
  const credited = figures?.creditedHc ?? null
  if (target > 0 && credited !== null) {
    if (Math.abs(credited - target) <= 1) return 'holiday'
    if (credited === 0) return 'shortTime'
  }
  return WEEKDAY_FIRST.test(label) ? 'shortTime' : 'holiday'
}

/** What a day without stampings is, from its label (and its figures for "nicht anwesend"). */
export function wholeDayKind(label: string, figures?: WholeDayFigures): StatementWholeDay | null {
  const text = label.trim()
  if (text === '' || WEEKDAY_LABELS.test(text) || FREE_DAY.test(text)) return null
  if (isNotPresentLabel(text)) return notPresentKind(text, figures)
  // Newer prints: the holiday's short name alone ("Neuj", "Hl.3"); SAP credits the target.
  if (isHolidayShortName(text)) return 'holiday'
  if (/^urlaub/i.test(text)) return 'vacation'
  if (/^krank/i.test(text)) return 'sick'
  if (/^zeitausgl|^gleitz|^glz\b/i.test(text)) return 'flextime'
  return 'other'
}
