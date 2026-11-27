/**
 * The quiet lines of a month whose first or last days belong to a calendar
 * week of the same import ("Oktober 2021 beginnt hier am 4. Okt – 1. – 3. Okt
 * gehören zu KW 39"): the week keeps those days, the month spreads its hours
 * over the rest (`edgeWeeks` of the plan).
 */
import type { SapFilePlan } from '@shared/importers'
import { useFormat, useT } from '@renderer/i18n'

export function useEdgeText(): (file: SapFilePlan) => string[] {
  const t = useT()
  const fmt = useFormat()
  return (file) => {
    const { period, range, edgeWeeks } = file
    if (period?.kind !== 'month' || !range || !edgeWeeks) return []
    const month = fmt.monthYear(period.year, period.month)
    return edgeWeeks.map((w) => {
      const one = w.days.from === w.days.to
      const days = one
        ? fmt.dayAndMonth(w.days.from)
        : fmt.dateRange(w.days.from, w.days.to, { year: false })
      const params = {
        month,
        days,
        week: fmt.weekLabel(w.week),
        date: fmt.dayAndMonth(w.edge === 'start' ? range.from : range.to)
      }
      if (w.edge === 'start')
        return t(one ? 'sapBookings.edgeStartOne' : 'sapBookings.edgeStart', params)
      return t(one ? 'sapBookings.edgeEndOne' : 'sapBookings.edgeEnd', params)
    })
  }
}
