/**
 * Everything one week card shows, computed from a narrow store subscription:
 * the card reads only its own 7 entries plus the 3 weeks before (for the
 * "recently used" suggestions), so editing one day re-renders at most the
 * cards that include that day.
 */
import { useMemo } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { addDays, mondayOf } from '@shared/calendar'
import { computeDay, type DayComputed } from '@shared/rules'
import type { DayEntry, IsoDate } from '@shared/types'
import {
  entryOf,
  useAppStore,
  useCategories,
  useDayContext,
  useProjectsById,
  useSettings,
  useToday
} from '@renderer/data'
import { hasExtraWeekend, visibleDays } from '../logic/visibleDays'
import {
  allocatedIds,
  recentIdsFromEntries,
  shouldSuggest,
  weekRows,
  type WeekRow
} from '../logic/weekRows'
import { summarizeWeek, type WeekSummary } from '../logic/weekSummary'
import { NO_IDS, useTimesheetUi } from '../state/timesheetUi'

/** Days before the week that count as "recently used" for suggestions (3 weeks). */
const LOOKBACK_DAYS = 21

export interface WeekModel {
  monday: IsoDate
  /** All 7 computed days, Monday first. */
  days: DayComputed[]
  /** Stored entries of the 7 days. */
  entries: (DayEntry | undefined)[]
  /** Visible day columns (subset of days). */
  visible: DayComputed[]
  /** Entries of the visible columns, same order. */
  visibleEntries: (DayEntry | undefined)[]
  /** A weekend column is shown only because it holds data (narrow column). */
  extraWeekend: boolean
  rows: WeekRow[]
  summary: WeekSummary
  isCurrent: boolean
  isFuture: boolean
  today: IsoDate
  /** Ids of every row, for excluding them in the project picker. */
  shownIds: string[]
  /** Projects used in the 3 weeks before, most recent first. */
  recentIds: string[]
  /** Projects with hours in the week before. */
  lastWeekIds: string[]
  /** Monday..Sunday. */
  weekDates: IsoDate[]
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
  const categories = useCategories()
  const added = useTimesheetUi((s) => s.added[monday] ?? NO_IDS)
  const dismissed = useTimesheetUi((s) => s.dismissed[monday] ?? NO_IDS)

  return useMemo(() => {
    const entries = all.slice(LOOKBACK_DAYS)
    const days = entries.map((e, i) => computeDay(dates[LOOKBACK_DAYS + i], e, ctx))
    const visibleDates = new Set(visibleDays(days, showWeekends))
    const visible = days.filter((d) => visibleDates.has(d.date))
    const visibleEntries = entries.filter((_, i) => visibleDates.has(days[i].date))
    const summary = summarizeWeek(days)
    const currentMonday = mondayOf(today)
    const isActive = (id: string) => projectsById.get(id)?.status === 'active'
    const recentIds = recentIdsFromEntries(all.slice(0, LOOKBACK_DAYS), isActive)
    const rows = weekRows({
      entries,
      projectsById,
      categoryOrder: new Map(categories.map((c) => [c.id, c.sortIndex])),
      addedIds: added,
      dismissedIds: dismissed,
      recentIds,
      showSuggestions: shouldSuggest(monday, currentMonday, summary.unassignedHc)
    })
    return {
      monday,
      days,
      entries,
      visible,
      visibleEntries,
      extraWeekend: hasExtraWeekend(days, showWeekends),
      rows,
      summary,
      isCurrent: monday === currentMonday,
      isFuture: monday > currentMonday,
      today,
      shownIds: rows.map((r) => r.projectId),
      recentIds,
      lastWeekIds: [...allocatedIds(all.slice(LOOKBACK_DAYS - 7, LOOKBACK_DAYS))].filter(isActive),
      weekDates: dates.slice(LOOKBACK_DAYS)
    }
  }, [all, dates, ctx, today, showWeekends, projectsById, categories, added, dismissed, monday])
}
