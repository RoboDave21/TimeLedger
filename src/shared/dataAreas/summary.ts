/**
 * How much each area holds right now: the counts on the rows of "Your data"
 * and in the questions before deleting.
 */
import type { AppData, Hc } from '../types'
import { projectImpact } from './remove'
import type { ProjectImpact } from './types'

export interface DataSummary {
  projects: number
  categories: number
  subPositions: number
  /** Days with any data. */
  days: number
  /** Years with days, ascending. */
  years: number[]
  /** Week segments with Whole week hours. */
  weeks: number
  /** All project hours (days and Whole week). */
  projectHc: Hc
  records: number
  corrections: number
  sapMonths: number
  /** What deleting all projects takes along. */
  projectsImpact: ProjectImpact
}

export function summarizeData(data: AppData): DataSummary {
  let days = 0
  for (const year of Object.values(data.days)) days += Object.keys(year).length
  const years = Object.keys(data.days)
    .filter((y) => Object.keys(data.days[y]).length > 0)
    .map(Number)
    .sort((a, b) => a - b)
  const projectsImpact = projectImpact(data, new Set(data.projects.projects.map((p) => p.id)))
  return {
    projects: data.projects.projects.length,
    categories: data.projects.categories.length,
    subPositions: data.projects.projects.reduce((s, p) => s + (p.subPositions?.length ?? 0), 0),
    days,
    years,
    weeks: Object.values(data.weekAllocations).filter((rows) => rows.length > 0).length,
    projectHc: projectsImpact.hoursHc,
    records: data.bookings.records.length,
    corrections: data.adjustments.flextime.length + data.adjustments.vacation.length,
    sapMonths: Object.keys(data.sapBalances).length,
    projectsImpact
  }
}
