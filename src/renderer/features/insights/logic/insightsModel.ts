/**
 * Everything the Insights screen shows for one period, computed in one pass
 * from the data: the totals (the same `combineSegments` the Timesheet's
 * month panel uses), counts of days, the flextime balance, the chart buckets,
 * hours per category, weekday averages, one row per project with hours and
 * the uncredited time (work outside the frame time, not credited), the
 * days that keep SAP's value where SAP credited differently and the marks
 * of "The year in days".
 * Only the counted range (the period up to today) is used.
 */
import { eachDay, isWeekend } from '@shared/calendar'
import { flextimeSeries } from '@shared/rules'
import {
  combineSegments,
  projectUsage,
  sharePct,
  summarizeRange,
  summarizeRangeSegments,
  sapDifferencesOf,
  uncreditedOf,
  weekdayAverages,
  type BucketKind,
  type PeriodSummary,
  type SapDifferenceSummary,
  type UncreditedSummary,
  type WeekdayAverage
} from '@shared/stats'
import type { AppData, DateRange, Hc, IsoDate, Project } from '@shared/types'
import { groupBuckets, type InsightsBucket } from './buckets'
import { categoryHours, categoryKeyOf, type CategoryHours } from './categories'
import { bucketKindFor, countedRange, type InsightsPeriod } from './period'
import { buildPeriodDays, type PeriodDays } from './periodDays'

export interface ProjectRow {
  projectId: string
  /** undefined for hours on a project that no longer exists */
  project?: Project
  /** category id, NO_CATEGORY when unknown */
  categoryId: string
  hc: Hc
  /** share of the worked hours in whole percent */
  sharePct: number | null
  /** dates with hours (a whole-week entry counts on its segment start) */
  days: number
  first: IsoDate
  last: IsoDate
  archived: boolean
}

export interface InsightsModel {
  /** The period cut at today. */
  range: DateRange
  bucketKind: BucketKind
  /** Target, Worked, Absence, Overtime, on projects, rest, share, projects. */
  total: PeriodSummary
  workedDays: number
  homeOfficeDays: number
  /** Days with a business trip, with training, of short-time work (shown only when > 0). */
  businessTripDays: number
  trainingDays: number
  shortTimeDays: number
  vacationDays: number
  /** Flextime balance at the end of the counted range. */
  flextimeEndHc: Hc
  /** Chart buckets (weeks or months). */
  buckets: InsightsBucket[]
  /** Month buckets (the project side panel always shows months). */
  months: InsightsBucket[]
  categories: CategoryHours[]
  weekdays: WeekdayAverage[]
  /** Projects with hours, most hours first. */
  projects: ProjectRow[]
  /** Work outside the frame time that was not credited, per day (same as the Timesheet). */
  uncredited: UncreditedSummary
  /** Days that keep SAP's value where SAP credited differently from the rules. */
  sapDiffs: SapDifferenceSummary
  /** "The year in days": one square per working day of the whole period. */
  calendar: PeriodDays
}

/**
 * A week bucket made only of weekend days without hours (a month that starts
 * on a Sunday): left out like the Timesheet leaves out such a week.
 */
function isEmptyWeekend(b: InsightsBucket): boolean {
  return (
    b.summary.workedHc === 0 &&
    b.summary.assignedHc === 0 &&
    eachDay(b.range).every((d) => isWeekend(d))
  )
}

/** null when the period starts after today. */
export function buildInsights(
  data: AppData,
  period: InsightsPeriod,
  today: IsoDate
): InsightsModel | null {
  const range = countedRange(period, today)
  if (!range) return null
  const { days, segments } = summarizeRangeSegments(data, range, today)
  const total = combineSegments(segments)
  const counts = summarizeRange(data, range, today)

  const balances = new Map(flextimeSeries(data, range, today).map((b) => [b.date, b.balanceHc]))
  const balanceAt = (date: IsoDate): Hc => balances.get(date) ?? 0
  const bucketKind = bucketKindFor(period)
  const months = groupBuckets(segments, 'month', balanceAt)

  const projectsById = new Map(data.projects.projects.map((p) => [p.id, p]))
  const categories = [...data.projects.categories].sort((a, b) => a.sortIndex - b.sortIndex)
  const known = new Set(categories.map((c) => c.id))
  const usage = projectUsage(data, range)
  const projects: ProjectRow[] = total.byProject.map((p) => {
    const project = projectsById.get(p.projectId)
    const u = usage.get(p.projectId)
    return {
      projectId: p.projectId,
      project,
      categoryId: categoryKeyOf(p.projectId, projectsById, known),
      hc: p.totalHc,
      sharePct: sharePct(p.totalHc, total.workedHc),
      days: u?.dayCount ?? 0,
      first: u?.firstDate ?? range.from,
      last: u?.lastDate ?? range.to,
      archived: project?.status === 'archived'
    }
  })

  return {
    range,
    bucketKind,
    total,
    workedDays: counts.workedDays,
    homeOfficeDays: counts.homeOfficeDays,
    businessTripDays: counts.businessTripDays,
    trainingDays: counts.trainingDays,
    shortTimeDays: counts.shortTimeDays,
    vacationDays: counts.vacationDays,
    flextimeEndHc: balanceAt(range.to),
    buckets:
      bucketKind === 'month'
        ? months
        : groupBuckets(segments, 'week', balanceAt).filter((b) => !isEmptyWeekend(b)),
    months,
    categories: categoryHours(total.byProject, projectsById, categories, total.workedHc),
    weekdays: weekdayAverages(days, data.settings.targetHcByWeekday),
    projects,
    uncredited: uncreditedOf(data, days),
    sapDiffs: sapDifferencesOf(data, days, today),
    calendar: buildPeriodDays(period.range, days, today)
  }
}
