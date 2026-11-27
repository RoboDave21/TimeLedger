import { ensureHolidayYear } from '../calendar/holidayLookup'
import type { AppData, CompanyDaySettings, HolidaysDoc, YearDays } from '../types'
import type { LegacyImportPlan } from './legacyPlan'

/**
 * Applies a planned import of the old workbook to the app data (pure, returns
 * new data; the store action wraps it in one undo step).
 */

/** The workbook's holidays; a year not stored yet is generated first (24 / 31 Dec per switch). */
function withHolidays(
  doc: HolidaysDoc,
  plan: LegacyImportPlan,
  companyDays: CompanyDaySettings
): HolidaysDoc {
  let next = doc
  for (const h of plan.holidays) {
    const year = h.date.slice(0, 4)
    next = ensureHolidayYear(next, Number(year), companyDays)
    const list = [...next[year], h].sort((a, b) => (a.date < b.date ? -1 : 1))
    next = { ...next, [year]: list }
  }
  return next
}

function withDays(days: AppData['days'], plan: LegacyImportPlan): AppData['days'] {
  if (plan.entries.length === 0) return days
  const next: Record<string, YearDays> = { ...days }
  for (const entry of plan.entries) {
    const year = entry.date.slice(0, 4)
    next[year] = { ...next[year], [entry.date]: entry }
  }
  return next
}

export function applyLegacyPlan(data: AppData, plan: LegacyImportPlan): AppData {
  const { projects } = plan
  const settings = {
    ...data.settings,
    profile: { ...data.settings.profile, ...plan.profile },
    flextime: plan.flextime
      ? { ...data.settings.flextime, ...plan.flextime }
      : data.settings.flextime
  }
  return {
    ...data,
    settings,
    projects: {
      categories: [...data.projects.categories, ...projects.recreatedCategories],
      projects: [...data.projects.projects, ...projects.newProjects]
    },
    holidays: withHolidays(data.holidays, plan, data.settings.companyDays),
    days: withDays(data.days, plan)
  }
}
