/** The period in words: "2026", "November 2026" or a custom range ("15 Oct – 14 Nov 2026"). */
import type { Format } from '@renderer/i18n'
import type { InsightsPeriod } from '../logic/period'

export function periodTitle(fmt: Format, period: InsightsPeriod): string {
  const { from, to } = period.range
  if (period.kind === 'year') return from.slice(0, 4)
  if (period.kind === 'month')
    return fmt.monthYear(Number(from.slice(0, 4)), Number(from.slice(5, 7)))
  return fmt.dateRange(from, to)
}
