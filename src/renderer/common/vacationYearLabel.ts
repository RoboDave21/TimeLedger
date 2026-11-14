/**
 * The name of a vacation year for the UI: the plain year when the vacation
 * year is the calendar year ("2026"), otherwise its date range ("1 Sep 2026 –
 * 31 Aug 2027"). Used by Settings > Vacation and the SAP check.
 */
import { isCalendarVacationYear, vacationYearRange, vacationYearStart } from '@shared/rules'
import { useSettings } from '@renderer/data'
import { useFormat } from '@renderer/i18n'

export function useVacationYearLabel(): (startYear: number) => string {
  const fmt = useFormat()
  const start = vacationYearStart(useSettings().vacation)
  return (startYear) => {
    if (isCalendarVacationYear(start)) return String(startYear)
    const { from, to } = vacationYearRange(startYear, start)
    return fmt.dateRange(from, to)
  }
}
