/**
 * The words of the merge dialog: the spellings of the result in one line
 * ("AG100123 until 03/2025, MAG100123 since 04/2025") and a month range
 * ("Jan 2024 – Mar 2025"). Month words: @renderer/common spellingText.ts.
 */
import { untilMonth, monthText } from '@renderer/common'
import type { Format, Translate } from '@renderer/i18n'
import type { ReceiverSpelling } from '@shared/types'

/** The spellings of the merged project in one line. */
export function spellingsLine(
  fmt: Format,
  t: Translate,
  list: readonly ReceiverSpelling[]
): string {
  if (list.length <= 1) return list[0]?.code ?? ''
  return list
    .map((s, i) => {
      const until = untilMonth(list, i)
      if (i === list.length - 1)
        return t('projects.merge.spellingSince', {
          code: s.code,
          month: monthText(fmt, s.from!, 'numeric')
        })
      if (i === 0)
        return t('projects.merge.spellingUntil', {
          code: s.code,
          month: monthText(fmt, until!, 'numeric')
        })
      return t('projects.merge.spellingBetween', {
        code: s.code,
        range: fmt.range(monthText(fmt, s.from!, 'numeric'), monthText(fmt, until!, 'numeric'))
      })
    })
    .join(', ')
}

/** First to last month with hours ("Jan 2024 – Mar 2025", one month alone). */
export function monthRangeText(fmt: Format, first: string, last: string): string {
  const from = monthText(fmt, first, 'short')
  return first === last ? from : fmt.range(from, monthText(fmt, last, 'short'))
}
