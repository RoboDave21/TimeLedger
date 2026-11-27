import { ensureHolidayYear } from '../calendar/holidayLookup'
import { getDayEntry } from '../rules/context'
import type {
  AppData,
  DayEntry,
  Hc,
  Holiday,
  IsoDate,
  LegacyImportDay,
  LegacyImportResult,
  Profile
} from '../types'
import { planLegacyProjects, type IdSource, type LegacyProjectPlan } from './legacyProjects'

/**
 * Plans the import of the old Excel workbook: what would be written to the app
 * data, plus the numbers the preview shows. Pure; applied by the data layer
 * (`applyLegacyImport`). Rules: docs/features/legacy-import.md.
 */

export interface LegacyImportOptions {
  /** Days that already have data: false = keep them (default), true = replace. */
  replaceExistingDays: boolean
  /** Also overwrite profile fields that are already filled. */
  replaceProfile: boolean
  /** Take over the flextime start balance and start date. */
  applyFlextimeStart: boolean
}

export interface LegacyImportPlan {
  projects: LegacyProjectPlan
  /** Day entries to write (each replaces the stored entry of its date). */
  entries: DayEntry[]
  newDays: number
  /** Days of the workbook that already have data in the app. */
  existingDays: number
  firstDate: IsoDate | null
  lastDate: IsoDate | null
  /** Figures of all days in the workbook (to compare with the file). */
  projectHc: Hc
  vacationDays: number
  flextimeDays: number
  holidays: Holiday[]
  /** Profile fields to write. */
  profile: Partial<Profile>
  /** Filled profile fields whose workbook value differs (written only with replaceProfile). */
  profileConflicts: (keyof Profile)[]
  flextime: { startBalanceHc: Hc; startDate: IsoDate } | null
}

/** Defaults: keep existing days and profile; take the flextime start only if none is set yet. */
export function defaultLegacyOptions(
  data: AppData,
  result: LegacyImportResult
): LegacyImportOptions {
  return {
    replaceExistingDays: false,
    replaceProfile: false,
    applyFlextimeStart:
      result.flextimeStartBalanceHc !== undefined && data.settings.flextime.startBalanceHc === 0
  }
}

function toEntry(day: LegacyImportDay, idByKey: Record<string, string>): DayEntry {
  const hcById = new Map<string, Hc>()
  for (const a of day.allocations) {
    const id = idByKey[a.projectKey]
    if (id) hcById.set(id, (hcById.get(id) ?? 0) + a.hc)
  }
  const entry: DayEntry = {
    date: day.date,
    intervals: day.intervals.map((iv) => ({ ...iv })),
    allocations: [...hcById].map(([projectId, hc]) => ({ projectId, hc }))
  }
  if (day.absence) entry.absence = { ...day.absence }
  if (day.workedOverrideHc !== undefined) {
    entry.workedOverrideHc = day.workedOverrideHc
    entry.workedOverrideSource = 'legacyExcel'
  }
  if (day.note) entry.note = day.note
  return entry
}

function planHolidays(data: AppData, holidays: Holiday[]): Holiday[] {
  let doc = data.holidays
  const out: Holiday[] = []
  for (const h of holidays) {
    const year = Number(h.date.slice(0, 4))
    doc = ensureHolidayYear(doc, year, data.settings.companyDays)
    const known = doc[String(year)].some((x) => x.date === h.date)
    if (!known && !out.some((x) => x.date === h.date)) out.push({ date: h.date, name: h.name })
  }
  return out
}

function planProfile(data: AppData, result: LegacyImportResult, replace: boolean) {
  const current = data.settings.profile
  const profile: Partial<Profile> = {}
  const conflicts: (keyof Profile)[] = []
  for (const key of Object.keys(result.profile) as (keyof Profile)[]) {
    const value = (result.profile[key] ?? '').trim()
    if (value === '' || value === current[key]) continue
    if (current[key].trim() !== '') conflicts.push(key)
    if (current[key].trim() === '' || replace) profile[key] = value
  }
  return { profile, conflicts }
}

export function planLegacyImport(
  data: AppData,
  result: LegacyImportResult,
  options: LegacyImportOptions,
  ids: IdSource
): LegacyImportPlan {
  const projects = planLegacyProjects(data, result.projects, ids)
  const days = [...result.days].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
  const entries: DayEntry[] = []
  let newDays = 0
  let existingDays = 0
  for (const day of days) {
    const exists = getDayEntry(data, day.date) !== undefined
    if (exists) existingDays++
    else newDays++
    if (!exists || options.replaceExistingDays) entries.push(toEntry(day, projects.idByKey))
  }
  const { profile, conflicts } = planProfile(data, result, options.replaceProfile)
  const start = result.flextimeStartBalanceHc
  return {
    projects,
    entries,
    newDays,
    existingDays,
    firstDate: days[0]?.date ?? null,
    lastDate: days[days.length - 1]?.date ?? null,
    projectHc: days.reduce((sum, d) => sum + d.allocations.reduce((s, a) => s + a.hc, 0), 0),
    vacationDays: days.filter((d) => d.absence?.type === 'vacation').length,
    flextimeDays: days.filter((d) => d.absence?.type === 'flextime').length,
    holidays: planHolidays(data, result.holidays),
    profile,
    profileConflicts: conflicts,
    flextime:
      options.applyFlextimeStart && start !== undefined
        ? { startBalanceHc: start, startDate: result.flextimeStartDate ?? `${result.year}-01-01` }
        : null
  }
}
