/**
 * Everything one week shows, computed from a narrow store subscription: the
 * week reads only its own 7 entries plus the 3 weeks before (for the
 * suggestion chips and "Like last week"), so editing one day re-renders at
 * most the weeks that include that day.
 */
import { useMemo } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { addDays } from '@shared/calendar'
import { computeDay, type DayComputed } from '@shared/rules'
import type { DayEntry, Hc, IsoDate } from '@shared/types'
import {
  entryOf,
  useAppStore,
  useBookedIndex,
  useDayContext,
  useProjectsById,
  useSettings,
  useToday
} from '@renderer/data'
import { hasExtraWeekend, visibleDays } from '../logic/visibleDays'
import {
  hoursByProject,
  recentIdsFromEntries,
  suggestionChips,
  weekRowIds
} from '../logic/weekRows'
import { summarizeWeek, type WeekSummary } from '../logic/weekSummary'
import { NO_IDS, useTimesheetUi } from '../state/timesheetUi'

/** Days before the week that count as "recently used" for the chips (3 weeks). */
const LOOKBACK_DAYS = 21

export interface WeekModel {
  monday: IsoDate
  /** All 7 computed days, Monday first. */
  days: DayComputed[]
  /** Stored entries of the 7 days. */
  entries: (DayEntry | undefined)[]
  /** Visible day columns (subset of days) and their entries. */
  visible: DayComputed[]
  visibleEntries: (DayEntry | undefined)[]
  /** A weekend column is shown only because it holds data (narrow column). */
  extraWeekend: boolean
  saturdayHasData: boolean
  sundayHasData: boolean
  summary: WeekSummary
  /** Project rows, sorted (most hours first, then added rows). */
  rowIds: string[]
  /** Suggested projects for the "+ project" chips. */
  chipIds: string[]
  /** Projects used in the 3 weeks before, most recent first (for the picker). */
  recentIds: string[]
  /** Hours per active project in the previous week (for "Like last week"). */
  previousByProject: Map<string, Hc>
  previousWorkedHc: Hc
  today: IsoDate
}

export function useWeekModel(monday: IsoDate): WeekModel {
  const dates = useMemo(
    () => Array.from({ length: LOOKBACK_DAYS + 7 }, (_, i) => addDays(monday, i - LOOKBACK_DAYS)),
    [monday]
  )
  const all = useAppStore(useShallow((s) => dates.map((d) => entryOf(s.data.days, d))))
  const ctx = useDayContext()
  const today = useToday()
  const showWeekends = useSettings().ui.showWeekends
  const projectsById = useProjectsById()
  const booked = useBookedIndex()
  const added = useTimesheetUi((s) => s.added[monday] ?? NO_IDS)

  return useMemo(() => {
    const entries = all.slice(LOOKBACK_DAYS)
    const days = entries.map((e, i) => computeDay(dates[LOOKBACK_DAYS + i], e, ctx))
    const visibleDates = new Set(visibleDays(days, showWeekends))
    const isActive = (id: string) => projectsById.get(id)?.status === 'active'
    const recentIds = recentIdsFromEntries(all.slice(0, LOOKBACK_DAYS), isActive)
    const rowIds = weekRowIds(entries, added, projectsById)
    const prevStart = LOOKBACK_DAYS - 7
    const prevEntries = all.slice(prevStart, LOOKBACK_DAYS)
    const previousByProject = new Map(
      [...hoursByProject(prevEntries)].filter(([id]) => isActive(id))
    )
    const previousWorkedHc = prevEntries.reduce(
      (sum, e, i) => sum + computeDay(dates[prevStart + i], e, ctx).workedHc,
      0
    )
    return {
      monday,
      days,
      entries,
      visible: days.filter((d) => visibleDates.has(d.date)),
      visibleEntries: entries.filter((_, i) => visibleDates.has(days[i].date)),
      extraWeekend: hasExtraWeekend(days, showWeekends),
      saturdayHasData: days[5].hasData,
      sundayHasData: days[6].hasData,
      summary: summarizeWeek(days, entries, booked),
      rowIds,
      chipIds: suggestionChips({ projectsById, shownIds: rowIds, recentIds }),
      recentIds,
      previousByProject,
      previousWorkedHc,
      today
    }
  }, [all, dates, ctx, today, showWeekends, projectsById, booked, added, monday])
}
