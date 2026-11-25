import { isValidIsoDate, toIsoDate } from '../calendar/dates'
import type { ClockMinutes, IntervalKind, IsoDate, TimeInterval } from '../types'

/**
 * Parses text copied from the GFOS time-system website (one line per clock
 * interval) into intervals per day. Tolerant of header/junk lines, blank lines,
 * missing clock-outs and space-separated variants. See docs/features/gfos-import.md.
 */

export interface GfosParsedDay {
  date: IsoDate
  intervals: TimeInterval[]
}

/** Why a line was skipped; the UI translates the code. */
export type GfosSkipReason = 'noDate' | 'invalidDate' | 'noClockTime' | 'invalidClockTime'

export interface GfosSkippedLine {
  lineNo: number
  text: string
  reason: GfosSkipReason
}

export interface GfosParseResult {
  days: GfosParsedDay[]
  skipped: GfosSkippedLine[]
}

const DATE_RE = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/
const TIME_RE = /^(\d{1,2}):(\d{2})$/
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

type LineResult = { date: IsoDate; interval: TimeInterval } | { reason: GfosSkipReason }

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
  if (dateIdx < 0) return { reason: 'noDate' }
  const date = parseDate(cells[dateIdx] ?? '')
  if (!date) return { reason: 'invalidDate' }
  const startIdx = cells.findIndex((c, i) => i > dateIdx && TIME_RE.test(c))
  if (startIdx < 0) return { reason: 'noClockTime' }
  const start = parseTime(cells[startIdx])
  if (start === null) return { reason: 'invalidClockTime' }
  const endCell = cells[startIdx + 1]
  const end = parseTime(endCell)
  if (end === null && endCell !== undefined && TIME_RE.test(endCell))
    return { reason: 'invalidClockTime' }
  return { date, interval: { start, end, ...noteAndKind(cells, startIdx, tabbed) } }
}

function intervalKey(iv: TimeInterval): string {
  return `${iv.start}|${iv.end ?? ''}|${iv.kind}|${iv.note ?? ''}`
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
    if ('reason' in r) {
      skipped.push({ lineNo: i + 1, text: line, reason: r.reason })
      return
    }
    let day = byDate.get(r.date)
    if (!day) byDate.set(r.date, (day = new Map()))
    day.set(intervalKey(r.interval), r.interval)
  })
  const days = [...byDate.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([date, ivs]) => ({ date, intervals: [...ivs.values()].sort(compareIntervals) }))
  return { days, skipped }
}
