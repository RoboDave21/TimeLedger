import { isValidIsoDate, toIsoDate } from '../calendar/dates'
import type { ClockMinutes, IntervalKind, IsoDate, TimeInterval } from '../types'

/**
 * Parses text copied from the GFOS time-system website (one line per clock
 * interval) into intervals per day. Tolerant of header/junk lines, blank lines,
 * missing clock-outs and space-separated variants. A line with a date or a
 * clock time that cannot be read is listed in `skipped` with the reason and
 * the failing cell; a line with neither (headings, button texts) is left out
 * silently. See docs/features/gfos-import.md.
 */

export interface GfosParsedDay {
  date: IsoDate
  intervals: TimeInterval[]
}

/** Why a line was skipped; the UI translates the code. */
export type GfosSkipReason =
  'noDate' | 'dateFormat' | 'invalidDate' | 'noClockTime' | 'invalidClockTime'

export interface GfosSkippedLine {
  lineNo: number
  text: string
  reason: GfosSkipReason
  /** The cell that failed ("7:6O", "31.02.2026", "1.9.26"), when one did. */
  value?: string
  /** The line's date, when it could be read. */
  date?: IsoDate
}

export interface GfosParseResult {
  days: GfosParsedDay[]
  skipped: GfosSkippedLine[]
}

const DATE_RE = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/
const TIME_RE = /^(\d{1,2}):(\d{2})$/
/** A cell meant as a clock time, also a mistyped one ("7:6O", "25:00", "07:5"). */
const TIME_LIKE_RE = /^[0-9OoIl]{1,2}:[0-9OoIl]{1,3}$/
/**
 * A clock-out typed with another separator ("16.30", "16,30"): meant as a
 * time, so it is a problem line - not "still clocked in".
 */
const TIME_TYPO_RE = /^\d{1,2}[.,;]\d{2}$/
/** A cell meant as a date in another form ("1.9.26", "2026-09-01", "01/09/2026"). */
const DATE_LIKE_RE = /^\d{1,4}[./-]\d{1,2}[./-]\d{1,4}$/
/** In tab-separated rows the note cell is this many cells after the start-time cell. */
const NOTE_OFFSET = 5

const KIND_PATTERNS: [IntervalKind, RegExp][] = [
  ['homeoffice', /home\s*office/i],
  // Passive travel first: its note may also say "Dienstreise".
  ['passiveTravel', /passive\s*(reisezeit|rz)\b/i],
  ['businessTrip', /dienstreise/i],
  ['training', /schulung|seminar/i],
  ['paidAbsence', /arzt|doctor|beh[oö]rde/i],
  ['flextime', /zeitausgleich|gleitzeit|\bGLZ\b/i]
]

export function kindFromNote(text: string): IntervalKind {
  for (const [kind, re] of KIND_PATTERNS) if (re.test(text)) return kind
  return 'office'
}

function parseDate(token: string): IsoDate | null {
  const m = DATE_RE.exec(token)
  if (!m) return null
  const date = toIsoDate(Number(m[3]), Number(m[2]), Number(m[1]))
  return isValidIsoDate(date) ? date : null
}

function parseTime(token: string | undefined): ClockMinutes | null {
  const m = token === undefined ? null : TIME_RE.exec(token)
  if (!m) return null
  const h = Number(m[1])
  const min = Number(m[2])
  return h <= 23 && min <= 59 ? h * 60 + min : null
}

function isTimeLike(cell: string): boolean {
  return TIME_LIKE_RE.test(cell) && /\d/.test(cell)
}

type LineResult =
  | { date: IsoDate; interval: TimeInterval }
  | { reason: GfosSkipReason; value?: string; date?: IsoDate }
  /** No date and no clock time at all: a heading, a button text, a footer - left out silently. */
  | null

/** A note that only names the kind ("Homeoffice", "Dienstreise"): the kind says it. */
const KIND_ONLY_NOTE = /^(home\s*office|dienstreise|passive\s*reisezeit|schulung)$/i

/** Kinds of work: the fallback search keeps no note for them. */
const WORK_KINDS: ReadonlySet<IntervalKind> = new Set([
  'office',
  'homeoffice',
  'businessTrip',
  'passiveTravel',
  'training'
])

/**
 * Kind and note of an interval from the note cell of the time system. The
 * note is kept unless it is empty or just names the kind ("Homeoffice",
 * "Dienstreise"). Also used by the old-workbook import (sheet "GFOS").
 */
export function intervalNoteFields(text: string): { kind: IntervalKind; note?: string } {
  const note = text.trim()
  const kind = kindFromNote(note)
  const keep = note !== '' && !KIND_ONLY_NOTE.test(note)
  return keep ? { kind, note } : { kind }
}

function noteAndKind(
  cells: string[],
  startIdx: number,
  tabbed: boolean
): { kind: IntervalKind; note?: string } {
  if (tabbed && cells.length > startIdx + NOTE_OFFSET) {
    return intervalNoteFields(cells[startIdx + NOTE_OFFSET] ?? '')
  }
  // Fallback: keyword search in the whole line; keep the matching word as note.
  const kind = kindFromNote(cells.join(' '))
  if (WORK_KINDS.has(kind)) return { kind }
  const re = KIND_PATTERNS.find(([k]) => k === kind)?.[1]
  const word = re ? cells.find((c) => re.test(c)) : undefined
  return word ? { kind, note: word } : { kind }
}

function parseLine(line: string): LineResult {
  const tabbed = line.includes('\t')
  const cells = tabbed ? line.split('\t').map((c) => c.trim()) : line.trim().split(/\s+/)
  const dateIdx = cells.findIndex((c) => DATE_RE.test(c))
  if (dateIdx < 0) {
    const dateLike = cells.find((c) => DATE_LIKE_RE.test(c))
    if (dateLike) return { reason: 'dateFormat', value: dateLike }
    return cells.some(isTimeLike) ? { reason: 'noDate' } : null
  }
  const dateCell = cells[dateIdx] ?? ''
  const date = parseDate(dateCell)
  if (!date) return { reason: 'invalidDate', value: dateCell }
  const startIdx = cells.findIndex((c, i) => i > dateIdx && isTimeLike(c))
  if (startIdx < 0) return { reason: 'noClockTime', date }
  const startCell = cells[startIdx] ?? ''
  const start = parseTime(startCell)
  if (start === null) return { reason: 'invalidClockTime', value: startCell, date }
  const endCell = cells[startIdx + 1]
  const end = parseTime(endCell)
  // A mistyped end ("16:5O", "16.30") would otherwise read as "still clocked in".
  if (end === null && endCell !== undefined && (isTimeLike(endCell) || TIME_TYPO_RE.test(endCell)))
    return { reason: 'invalidClockTime', value: endCell, date }
  return { date, interval: { start, end, ...noteAndKind(cells, startIdx, tabbed) } }
}

/** Same start and end = the same stamping (pasted twice, maybe with another note). */
function intervalKey(iv: TimeInterval): string {
  return `${iv.start}|${iv.end ?? ''}`
}

/**
 * One stamping pasted twice counts once: the notes are joined ("A; B"), and
 * a kind named by a note wins over plain office time.
 */
function mergeStamping(a: TimeInterval, b: TimeInterval): TimeInterval {
  const kind = a.kind === 'office' ? b.kind : a.kind
  const notes = [a.note, b.note].filter((n): n is string => !!n)
  const note = [...new Set(notes)].join('; ')
  return note ? { start: a.start, end: a.end, kind, note } : { start: a.start, end: a.end, kind }
}

export function compareIntervals(a: TimeInterval, b: TimeInterval): number {
  return (
    a.start - b.start || (a.end ?? Number.MAX_SAFE_INTEGER) - (b.end ?? Number.MAX_SAFE_INTEGER)
  )
}

export function parseGfosPaste(text: string): GfosParseResult {
  const byDate = new Map<IsoDate, Map<string, TimeInterval>>()
  const skipped: GfosParseResult['skipped'] = []
  text.split(/\r\n|\r|\n/).forEach((line, i) => {
    if (line.trim() === '') return
    const r = parseLine(line)
    if (r === null) return
    if ('reason' in r) {
      skipped.push({ lineNo: i + 1, text: line, ...r })
      return
    }
    let day = byDate.get(r.date)
    if (!day) byDate.set(r.date, (day = new Map()))
    const key = intervalKey(r.interval)
    const known = day.get(key)
    day.set(key, known ? mergeStamping(known, r.interval) : r.interval)
  })
  const days = [...byDate.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([date, ivs]) => ({ date, intervals: [...ivs.values()].sort(compareIntervals) }))
  return { days, skipped }
}
