import { join } from 'node:path'
import {
  allDefaultTemplates,
  convertSubPositionCodes,
  normalizeSubPositionSettings,
  type SubPositionDocs
} from '@shared/projects'
import type { YearDays } from '@shared/types'
import { createBackup } from './backup'
import { daysFile, docFile, listDayYears } from './dataStore'
import { readJson, writeJsonAtomic } from './jsonFile'
import { isPlainObject } from './normalize'

/**
 * Data format 1 -> 2 (sub-positions): projects whose receiver held an AF
 * number + ending ("AF100001.3.00.07") become project + sub-position
 * (convertSubPositionCodes in @shared/projects has the rules). First a copy of
 * the whole folder goes to backups/before-format-2_<timestamp> - a name the
 * backup pruning never deletes. Only changed files are written; projects.json
 * last, so a run that stops half-way is simply repeated at the next start
 * (the conversion gives the same result on half-written files).
 */

export const MIGRATION_BACKUP_PREFIX = 'before-format-2_'

function list<T>(value: unknown, key: string): T[] {
  return isPlainObject(value) && Array.isArray(value[key]) ? (value[key] as T[]) : []
}

export async function migrateToSubPositions(
  dataDir: string,
  now: Date = new Date()
): Promise<void> {
  const projectsRaw = await readJson(docFile(dataDir, 'projects'))
  if (!isPlainObject(projectsRaw) || !Array.isArray(projectsRaw.projects)) return

  const settings = await readJson(docFile(dataDir, 'settings'))
  // Either settings shape (0.3.0 { prefix, defaults } or kinds): only the names count here.
  const subSettings = isPlainObject(settings) ? settings.subPositions : undefined
  const templates = allDefaultTemplates(normalizeSubPositionSettings(subSettings))

  const days: Record<string, YearDays> = {}
  for (const year of await listDayYears(dataDir)) {
    const value = await readJson(daysFile(dataDir, year))
    if (isPlainObject(value)) days[year] = value as YearDays
  }
  const weekRaw = await readJson(docFile(dataDir, 'weekAllocations'))
  const bookingsRaw = await readJson(docFile(dataDir, 'bookings'))
  const docs: SubPositionDocs = {
    projects: projectsRaw as unknown as SubPositionDocs['projects'],
    days,
    weekAllocations: isPlainObject(weekRaw) ? (weekRaw as SubPositionDocs['weekAllocations']) : {},
    bookings: isPlainObject(bookingsRaw)
      ? { ...bookingsRaw, records: list(bookingsRaw, 'records') }
      : { records: [] }
  }

  const result = convertSubPositionCodes(docs, templates)
  if (result.converted.length === 0) return

  await createBackup(dataDir, now, MIGRATION_BACKUP_PREFIX)
  const { changed } = result
  for (const year of changed.years) {
    await writeJsonAtomic(daysFile(dataDir, year), result.docs.days[year])
  }
  if (changed.weekAllocations) {
    await writeJsonAtomic(docFile(dataDir, 'weekAllocations'), result.docs.weekAllocations)
  }
  if (changed.bookings) {
    await writeJsonAtomic(docFile(dataDir, 'bookings'), result.docs.bookings)
  }
  await writeJsonAtomic(join(dataDir, 'projects.json'), result.docs.projects)
}
