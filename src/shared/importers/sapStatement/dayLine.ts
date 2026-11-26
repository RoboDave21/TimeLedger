import type { ClockMinutes, Hc } from '../../types'
import {
  isClockToken,
  isSapNumber,
  numberRightEdge,
  parseSapClock,
  parseSapHc,
  tokenize,
  type Token
} from './tokens'

/**
 * One line of the day table ("Einzelergebnisse"): day number, label, start
 * and end of a stamping and the figures. Numbers are right-aligned under the
 * column header, and a column can be empty (a vacation day has no
 * "Ist.o.pRZ"), so each number is placed by its position: the column whose
 * header ends closest to it. Without a usable header the order of the
 * numbers decides (see `byCount`).
 */

export type ValueColumn = 'erf' | 'target' | 'credited' | 'workedUncut' | 'flex' | 'extra'

export interface ColumnLayout {
  columns: { name: ValueColumn; right: number }[]
  /** A day number must start before this column (the "Text" column). */
  textStart: number
}

/** How far a number may sit from its header's right edge. */
const MAX_SHIFT = 4
/** Without a header, a day number must start before this column. */
const DEFAULT_TEXT_START = 12

function columnName(header: string): ValueColumn | null {
  if (/^erf/i.test(header)) return 'erf'
  if (/^soll/i.test(header)) return 'target'
  // "Rahmz" of the old layout (up to about 03/2019) is the credited time, like "Ist.Z.".
  if (/^ist\.?z/i.test(header) || /^rahmz/i.test(header)) return 'credited'
  if (/^ist\.?o/i.test(header)) return 'workedUncut'
  if (/^glz/i.test(header)) return 'flex'
  if (/^(pfl|frei|kustd)/i.test(header)) return 'extra'
  return null
}

/** The column header line ("Tag Text Beguz Enduz erf. Sollz ..."), or null for any other line. */
export function layoutFromHeader(line: string): ColumnLayout | null {
  const tokens = tokenize(line)
  if (!tokens.some((t) => /^beguz/i.test(t.text)) || !tokens.some((t) => /^soll/i.test(t.text)))
    return null
  const columns: ColumnLayout['columns'] = []
  for (const t of tokens) {
    const name = columnName(t.text)
    if (name) columns.push({ name, right: t.end })
  }
  const text = tokens.find((t) => /^text$/i.test(t.text))
  return { columns, textStart: text ? text.start : DEFAULT_TEXT_START }
}

/** `new` = the header has "Ist.o.pRZ"; `old` = "Rahmz" without it. */
export function layoutKind(layout: ColumnLayout): 'old' | 'new' {
  return layout.columns.some((c) => c.name === 'workedUncut') ? 'new' : 'old'
}

export type DayValues = Partial<Record<Exclude<ValueColumn, 'extra'>, Hc>>

export interface DayTableLine {
  dayNo: number | null
  label: string
  start: ClockMinutes | null
  end: ClockMinutes | null
  /** A clock time that does not exist ("25:10"). */
  badTime: boolean
  /** That clock time as printed. */
  badTimeText?: string
  values: DayValues
  weekSum: boolean
}

const ORDER_WITH_ALT: ValueColumn[] = ['target', 'credited', 'workedUncut', 'flex']
const ORDER_WITHOUT_ALT: ValueColumn[] = ['target', 'credited', 'flex']

/** Fallback: the figures in their printed order (an empty "Ist.o.pRZ" leaves 3). */
function byCount(nums: Token[], hasTimes: boolean): ValueColumn[] {
  const names: ValueColumn[] = []
  let rest = nums.length
  if (hasTimes && rest > 0) {
    names.push('erf')
    rest--
  }
  const order = rest >= 4 ? ORDER_WITH_ALT : ORDER_WITHOUT_ALT
  for (let i = 0; i < rest; i++) names.push(order[i] ?? 'extra')
  return names
}

/** Nearest header to the left-to-right numbers, never going back; null when one is too far. */
function byPosition(nums: Token[], layout: ColumnLayout): ValueColumn[] | null {
  const names: ValueColumn[] = []
  let from = 0
  for (const token of nums) {
    const edge = numberRightEdge(token)
    let best = -1
    for (let i = from; i < layout.columns.length; i++) {
      const col = layout.columns[i]!
      if (best < 0 || Math.abs(col.right - edge) < Math.abs(layout.columns[best]!.right - edge))
        best = i
    }
    if (best < 0 || Math.abs(layout.columns[best]!.right - edge) > MAX_SHIFT) return null
    names.push(layout.columns[best]!.name)
    from = best + 1
  }
  return names
}

export function parseDayTableLine(line: string, layout: ColumnLayout | null): DayTableLine | null {
  const tokens = tokenize(line)
  if (tokens.length === 0) return null
  let i = 0
  let dayNo: number | null = null
  const first = tokens[0]!
  if (/^\d{1,2}$/.test(first.text) && first.start < (layout?.textStart ?? DEFAULT_TEXT_START)) {
    dayNo = Number(first.text)
    i = 1
  }
  const isData = (t: Token): boolean => isClockToken(t.text) || isSapNumber(t.text)
  const labelTokens: Token[] = []
  while (i < tokens.length && !isData(tokens[i]!)) labelTokens.push(tokens[i++]!)
  const label =
    labelTokens.length > 0
      ? line.slice(labelTokens[0]!.start, labelTokens[labelTokens.length - 1]!.end)
      : ''

  const times: Token[] = []
  while (i < tokens.length && times.length < 2 && isClockToken(tokens[i]!.text))
    times.push(tokens[i++]!)
  // Figures; trailing text (the "TAZP" code such as "GNMD") is ignored.
  const nums = tokens.slice(i).filter((t) => isSapNumber(t.text))

  const start = times[0] ? parseSapClock(times[0].text) : null
  const end = times[1] ? parseSapClock(times[1].text) : null
  const bad = times.find((t) => parseSapClock(t.text) === null)

  const names = (layout ? byPosition(nums, layout) : null) ?? byCount(nums, times.length > 0)
  const values: DayValues = {}
  nums.forEach((token, k) => {
    const name = names[k]
    if (name && name !== 'extra') values[name] = parseSapHc(token.text) ?? undefined
  })
  return {
    dayNo,
    label,
    start,
    end,
    badTime: bad !== undefined,
    ...(bad ? { badTimeText: bad.text } : {}),
    values,
    weekSum: /^wochensumme/i.test(label)
  }
}

/** True when the line carries figures of the day (not only the stamping's own duration). */
export function hasDayFigures(values: DayValues): boolean {
  return values.target !== undefined || values.credited !== undefined || values.flex !== undefined
}
