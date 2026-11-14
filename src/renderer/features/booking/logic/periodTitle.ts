/**
 * The chosen period's name on the SAP Booking screen (heading, top bar, dialogs,
 * toasts) in the UI language. Day, week and month use the booking label
 * ("November 2026", "KW46 November 2026"); a custom range is written like
 * every range in the UI (one dash style, `fmt.range` / `fmt.dateRange`):
 * "Oktober – November 2026", "KW 34 – 36 2026", "21. – 25. Aug 2026".
 * The SAP text keeps its own compact form (`periodLabel`).
 */
import { customRangeShape, effectiveKind, periodLabel, type BookingPeriod } from '@shared/booking'
import type { Language } from '@shared/types'
import { formatFor } from '@renderer/i18n'

export function periodTitle(period: BookingPeriod, lang: Language): string {
  if (effectiveKind(period) !== 'custom') return periodLabel(period, lang)
  const fmt = formatFor(lang)
  const shape = customRangeShape(period.range)
  if (shape.kind === 'months') {
    const { from: a, to: b } = shape
    return a.year === b.year
      ? fmt.range(fmt.monthName(a.month), fmt.monthYear(b.year, b.month))
      : fmt.range(fmt.monthYear(a.year, a.month), fmt.monthYear(b.year, b.month))
  }
  if (shape.kind === 'weeks') {
    const { from: a, to: b } = shape
    return a.year === b.year
      ? `${fmt.range(fmt.weekLabel(a.week), String(b.week))} ${a.year}`
      : fmt.range(`${fmt.weekLabel(a.week)} ${a.year}`, `${fmt.weekLabel(b.week)} ${b.year}`)
  }
  return fmt.dateRange(period.range.from, period.range.to)
}
