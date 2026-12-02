/**
 * The words for the spellings of a receiver in SAP (AG100123 until 03/2025,
 * MAG100123 since 04/2025): months, the range each spelling applies with its
 * hours, the project list's quiet line and its tooltip. Logic:
 * @shared/projects spellings.ts / spellingUsage.ts.
 */
import { shiftMonthKey, spellingUsage, type SpellingUsage } from '@shared/projects'
import type { Hc, ReceiverSpelling } from '@shared/types'
import type { Format, Translate } from '@renderer/i18n'

export type MonthStyle = 'long' | 'short' | 'numeric'

/** A month key "2025-03" in words: "March 2025", "Mar 2025" or "03/2025". */
export function monthText(fmt: Format, key: string, style: MonthStyle): string {
  const year = +key.slice(0, 4)
  const month = +key.slice(5, 7)
  if (style === 'long') return fmt.monthYear(year, month)
  return style === 'short' ? fmt.monthShortYear(year, month) : fmt.monthNumeric(year, month)
}

/** The last month a spelling applies (the month before the next one's); undefined for the last. */
export function untilMonth(list: readonly ReceiverSpelling[], index: number): string | undefined {
  const next = list[index + 1]?.from
  return next ? shiftMonthKey(next, -1) : undefined
}

/**
 * When a spelling applies, in words: "Jan 2024 – Mar 2025" (the first one
 * from its first month with hours, else "from the beginning"), the last one
 * "since Apr 2025".
 */
export function spellingRangeText(
  fmt: Format,
  t: Translate,
  list: readonly ReceiverSpelling[],
  index: number,
  usage?: SpellingUsage
): string {
  const s = list[index]
  const start = s.from ?? usage?.firstMonth
  const startText = start ? monthText(fmt, start, 'short') : t('spellings.fromStart')
  const until = untilMonth(list, index)
  if (!until) return t('spellings.tipSince', { month: startText })
  return fmt.range(startText, monthText(fmt, until, 'short'))
}

/** One line per spelling with its range and hours (the project list's tooltip). */
export function spellingTipLines(
  fmt: Format,
  t: Translate,
  list: readonly ReceiverSpelling[],
  months: ReadonlyMap<string, Hc> | undefined
): string[] {
  return spellingUsage(list, months).map((u, i) => {
    const range = spellingRangeText(fmt, t, list, i, u)
    return u.hc > 0
      ? t('spellings.tipRange', {
          code: u.spelling.code,
          range,
          hours: fmt.hours(u.hc, { trimZeros: true })
        })
      : t('spellings.tipNoHours', { code: u.spelling.code, range })
  })
}

/** The quiet line under the receiver: the spelling before the current one ("until 03/2025 AG100123"). */
export function earlierLine(
  fmt: Format,
  t: Translate,
  list: readonly ReceiverSpelling[]
): string | null {
  if (list.length < 2) return null
  const index = list.length - 2
  const until = untilMonth(list, index)!
  return t('spellings.untilLine', {
    month: monthText(fmt, until, 'numeric'),
    code: list[index].code
  })
}
