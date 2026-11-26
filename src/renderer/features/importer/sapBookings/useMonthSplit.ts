/**
 * The quiet line of a calendar week that spans two months: how many SAP
 * hours go to which month ("KW 40 → September 12,00 h · Oktober 28,00 h";
 * in the many-periods list without the week, it stands right beside it).
 */
import type { SapFilePlan } from '@shared/importers'
import { useFormat, useT } from '@renderer/i18n'
import { monthSplit } from '../logic/sapBookingsModel'

export function useMonthSplitText(): (file: SapFilePlan, withWeek?: boolean) => string | null {
  const t = useT()
  const fmt = useFormat()
  return (file, withWeek = true) => {
    const shares = monthSplit(file)
    if (!shares || file.period?.kind !== 'week') return null
    const parts = shares
      .map((s) =>
        t('sapBookings.monthSplitPart', {
          month: fmt.monthName(s.month),
          hours: fmt.hours(s.hc, { unit: true })
        })
      )
      .join(' · ')
    const week = withWeek ? fmt.weekLabel(file.period.week) : ''
    return t('sapBookings.monthSplit', { week, parts }).trim()
  }
}
