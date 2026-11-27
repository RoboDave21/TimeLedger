import type { AppData, IsoDate, MonthDay, SapStatementFile } from '../../types'
import { withEntries } from './apply'
import { filledEntries, planDays } from './days'
import { protectedFromOf } from './flexRows'
import { planFlextime } from './flextime'
import { applyHolidayChanges, planHolidays, withCalendarHolidays } from './holidays'
import { buildPreview } from './preview'
import { balancesOfPeriods } from './sapBalances'
import { importSource } from './source'
import type { SapImportPlan } from './types'
import { planVacation } from './vacation'

/**
 * The import of old years from many parsed SAP time statements: collects
 * them (later print wins), then plans step by step on the data as it will
 * be - holidays first (they set the targets), then the days, then the
 * flextime chain and the vacation years on the data with the imported days -
 * and builds the preview. Nothing is written here (`applySapImport`).
 * See docs/features/sap-old-years-import.md.
 */

export interface SapImportOptions {
  /** The vacation year start the user confirmed in the preview (default: their setting). */
  vacationYearStart?: MonthDay
}

export function planSapImport(
  data: AppData,
  files: readonly SapStatementFile[],
  today: IsoDate,
  options: SapImportOptions = {}
): SapImportPlan {
  const source = withCalendarHolidays(importSource(files), data)
  const protectedFrom = protectedFromOf(data)
  const holidays = planHolidays(data, source, protectedFrom)
  const withHolidays = applyHolidayChanges(data, holidays, null)
  const { days, ruleDifferences } = planDays(withHolidays, source, protectedFrom, today)
  const after = withEntries(withHolidays, filledEntries(days))
  const rest: Omit<SapImportPlan, 'preview'> = {
    days,
    ruleDifferences,
    holidays,
    flextime: planFlextime({ old: data, after, periods: source.periods, protectedFrom, today }),
    vacation: planVacation(data, after, source.periods, today, options.vacationYearStart),
    balances: balancesOfPeriods(source.periods),
    missingMonths: source.missingMonths,
    duplicates: source.duplicates
  }
  return { ...rest, preview: buildPreview(rest, source, files.length) }
}
