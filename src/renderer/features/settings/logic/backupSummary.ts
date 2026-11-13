/**
 * What a backup file contains, for the confirmation before "Import from a
 * backup file" replaces all data: whose data, how many projects and days,
 * which period, how many SAP bookings.
 */
import type { AppData, IsoDate } from '@shared/types'

export interface BackupSummary {
  /** "Jane Doe", or '' when the profile is empty. */
  name: string
  projects: number
  archivedProjects: number
  /** Days with any stored data. */
  days: number
  firstDate: IsoDate | null
  lastDate: IsoDate | null
  bookings: number
}

export function summarizeBackup(data: AppData): BackupSummary {
  let days = 0
  let firstDate: IsoDate | null = null
  let lastDate: IsoDate | null = null
  for (const year of Object.values(data.days)) {
    for (const date of Object.keys(year)) {
      days++
      if (firstDate === null || date < firstDate) firstDate = date
      if (lastDate === null || date > lastDate) lastDate = date
    }
  }
  const projects = data.projects.projects
  const { firstName, lastName } = data.settings.profile
  return {
    name: `${firstName} ${lastName}`.trim(),
    projects: projects.length,
    archivedProjects: projects.filter((p) => p.status === 'archived').length,
    days,
    firstDate,
    lastDate,
    bookings: data.bookings.records.length
  }
}
