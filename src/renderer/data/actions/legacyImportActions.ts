import {
  applyLegacyPlan,
  defaultLegacyOptions,
  planLegacyImport,
  type LegacyImportOptions,
  type LegacyImportPlan
} from '@shared/importers'
import type { LegacyImportResult } from '@shared/types'
import { newId } from '@shared/util'
import { commit } from '../history'
import { getData } from '../store'
import { ensureHolidayYears } from './holidayActions'

/**
 * Applies the old Excel workbook (read by the main process) as ONE undo step:
 * new projects, days, holidays, profile fields and flextime start. The plan
 * is made on the current data, exactly like the preview shows it.
 */

/** The preview's starting options for this workbook and the current data. */
export function defaultLegacyImportOptions(result: LegacyImportResult): LegacyImportOptions {
  return defaultLegacyOptions(getData(), result)
}

/** Plans the import on the current data (new project ids are assigned here). */
export function planLegacyImportNow(
  result: LegacyImportResult,
  options: LegacyImportOptions
): LegacyImportPlan {
  return planLegacyImport(getData(), result, options, {
    newId: () => newId('prj'),
    createdAt: new Date().toISOString()
  })
}

/** True when applying the plan would not change anything. */
export function isEmptyLegacyPlan(plan: LegacyImportPlan): boolean {
  return (
    plan.entries.length === 0 &&
    plan.projects.newProjects.length === 0 &&
    plan.holidays.length === 0 &&
    Object.keys(plan.profile).length === 0 &&
    plan.flextime === null
  )
}

/** Returns the applied plan, or null when there was nothing to write. */
export function applyLegacyImport(
  result: LegacyImportResult,
  options: LegacyImportOptions
): LegacyImportPlan | null {
  // Generate the built-in holidays of the affected years first (not an undo
  // step, like the timesheet does), so the workbook's holidays are added to
  // them instead of replacing them.
  const years = new Set([...result.days, ...result.holidays].map((d) => Number(d.date.slice(0, 4))))
  ensureHolidayYears([...years])
  const plan = planLegacyImportNow(result, options)
  if (isEmptyLegacyPlan(plan)) return null
  commit('importWorkbook', (data) => applyLegacyPlan(data, plan))
  return plan
}
