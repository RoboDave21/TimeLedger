import { addDays, toIsoDate } from '../calendar/dates'
import type { DateRange, IsoDate, Project, ReceiverSpelling, SubPosition } from '../types'

/**
 * The spellings of a project's SAP receiver over time (AG100123 until
 * 03/2025, MAG100123 since 04/2025): one project, but a booking of an old
 * month uses the spelling SAP had then. Stored as `Project.spellings`
 * (oldest first, each with the first month it applies; the first one from
 * the beginning; the last one always the project's `code`). This file:
 * the clean list, which spelling applies when, and the owner's edits in the
 * project dialog. Learning them from SAP files: spellingFacts.ts; hours per
 * spelling: spellingUsage.ts. Doc: docs/features/projects.md ("Spellings in SAP").
 */

const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/

/** A month key "YYYY-MM"? */
export function isMonthKey(value: unknown): value is string {
  return typeof value === 'string' && MONTH_RE.test(value)
}

/** The month key of a date ("2025-03-31" -> "2025-03"). */
export function monthKeyOf(date: IsoDate): string {
  return date.slice(0, 7)
}

/** The month after / before a month key. */
export function shiftMonthKey(month: string, n: number): string {
  const index = +month.slice(0, 4) * 12 + (+month.slice(5, 7) - 1) + n
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`
}

/** First day of a month key. */
export function firstDayOf(month: string): IsoDate {
  return toIsoDate(+month.slice(0, 4), +month.slice(5, 7), 1)
}

/** The form spellings are compared in: no spaces around, upper case. */
function norm(code: string): string {
  return code.trim().toUpperCase()
}

export function sameSpelling(a: string, b: string): boolean {
  return norm(a) === norm(b)
}

/** `b` is `a` with an "M" in front (the changeover added it: AG... -> MAG...). */
export function isMSpellingOf(b: string, a: string): boolean {
  return norm(b) === `M${norm(a)}`
}

/**
 * A list put in order without touching the codes: entries without a code
 * dropped, oldest first (one per month - of two the later in the list wins;
 * the first one without a month = from the beginning), neighbours with the
 * same spelling joined. Always at least one entry when the list had one.
 */
export function tidySpellings(list: readonly ReceiverSpelling[]): ReceiverSpelling[] {
  const byMonth = new Map<string, string>()
  for (const s of list) {
    if (typeof s?.code !== 'string' || s.code.trim() === '') continue
    byMonth.set(isMonthKey(s.from) ? s.from : '', s.code.trim())
  }
  const out: ReceiverSpelling[] = []
  for (const month of [...byMonth.keys()].sort()) {
    const code = byMonth.get(month)!
    if (out.length > 0 && sameSpelling(out[out.length - 1].code, code)) continue
    out.push(out.length === 0 ? { code } : { code, from: month })
  }
  return out
}

/**
 * The spellings of a project: the stored list tidied, the last one the
 * project's code. Always at least one entry (`[{ code }]` without a history).
 */
export function spellingsOf(project: Pick<Project, 'code' | 'spellings'>): ReceiverSpelling[] {
  const code = project.code.trim()
  if (code === '' || !project.spellings?.length) return [{ code }]
  const list = tidySpellings(project.spellings)
  if (list.length === 0) return [{ code }]
  list[list.length - 1] = { ...list[list.length - 1], code }
  return tidySpellings(list)
}

/** What a project stores: its spellings, or undefined with only one (or no receiver). */
export function storedSpellings(
  project: Pick<Project, 'code' | 'spellings'>
): ReceiverSpelling[] | undefined {
  const list = spellingsOf(project)
  return list.length > 1 ? list : undefined
}

/** The project with its spellings stored cleanly (the field left out with only one). */
export function withStoredSpellings<P extends Pick<Project, 'code' | 'spellings'>>(project: P): P {
  const spellings = storedSpellings(project)
  const next = { ...project }
  if (spellings) next.spellings = spellings
  else delete next.spellings
  return next
}

/** The spelling of a list in a month: the last one whose month has begun, else the first. */
export function spellingIn(list: readonly ReceiverSpelling[], month: string): string {
  let code = list[0]?.code ?? ''
  for (const s of list) if (s.from !== undefined && s.from <= month) code = s.code
  return code
}

/** The project's receiver (without sub-position) as SAP wrote it in that month. */
export function codeInMonth(project: Pick<Project, 'code' | 'spellings'>, month: string): string {
  return spellingIn(spellingsOf(project), month)
}

/** The full receiver of a target on a date: the spelling of then + the sub-position's ending. */
export function receiverOn(project: Project, sub: SubPosition | undefined, date: IsoDate): string {
  const code = codeInMonth(project, monthKeyOf(date))
  return sub ? `${code}${sub.ending}` : code
}

/** A part of a date range with one spelling. */
export interface SpellingPart {
  code: string
  range: DateRange
}

/** The spellings valid within a date range, in order (one part unless it spans a change). */
export function spellingParts(project: Project, range: DateRange): SpellingPart[] {
  const parts: SpellingPart[] = []
  let from = range.from
  let code = codeInMonth(project, monthKeyOf(from))
  for (const s of spellingsOf(project)) {
    if (s.from === undefined) continue
    const start = firstDayOf(s.from)
    if (start <= range.from || start > range.to || sameSpelling(s.code, code)) continue
    parts.push({ code, range: { from, to: addDays(start, -1) } })
    from = start
    code = s.code
  }
  parts.push({ code, range: { from, to: range.to } })
  return parts
}

/* ----- The owner's edits in the project dialog (the list is then stored cleaned). ----- */

/** Entry `index` (not the first) applies from another month. */
export function withSpellingMonth(
  list: readonly ReceiverSpelling[],
  index: number,
  month: string
): ReceiverSpelling[] {
  return list.map((s, i) => (i === index && i > 0 ? { ...s, from: month } : s))
}

/** An earlier spelling in front; the one that was first applies from `month`. */
export function withEarlierSpelling(
  list: readonly ReceiverSpelling[],
  code: string,
  month: string
): ReceiverSpelling[] {
  return [{ code }, ...list.map((s, i) => (i === 0 ? { ...s, from: month } : s))]
}

/** Entry `index` removed (not the last, the current receiver): its months go to the one before. */
export function withoutSpelling(
  list: readonly ReceiverSpelling[],
  index: number
): ReceiverSpelling[] {
  if (index >= list.length - 1) return [...list]
  const rest = list.filter((_, i) => i !== index)
  return rest.map((s, i) => (i === 0 ? { code: s.code } : s))
}

/** A spelling to suggest for "Earlier spelling": the oldest one without its leading "M" (else none). */
export function suggestedEarlierSpelling(list: readonly ReceiverSpelling[]): string {
  const c = list[0]?.code.trim() ?? ''
  return /^M(AG|AF)/i.test(c) ? c.slice(1) : ''
}
