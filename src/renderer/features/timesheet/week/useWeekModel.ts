/**
 * Everything one week segment shows, computed from a narrow store
 * subscription: the week reads only its own 7 entries plus the week before
 * (to know whether "Like last week" has something to copy) and the
 * week-level allocations, so editing one day re-renders at most the weeks
 * that include that day. Days of the week outside the segment (they belong
 * to the neighbouring month) are computed for the column layout only.
 */
import { useMemo } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { addDays, type WeekSegment } from '@shared/calendar'
import { computeDay, type DayComputed } from '@shared/rules'
import type { Allocation, DayEntry, IsoDate } from '@shared/types'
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
import { hoursByProject, weekRowIds } from '../logic/weekRows'
import { summarizeWeek, type WeekSummary } from '../logic/weekSummary'
import { NO_IDS, useTimesheetUi } from '../state/timesheetUi'

/** Days before the week the model reads (the previous week, for "Like last week"). */
const LOOKBACK_DAYS = 7
const NO_ALLOCATIONS: Allocation[] = []

export interface WeekModel {
  segment: WeekSegment
  /** Segment start: the key of this week in the UI state and in weekAllocations. */
  start: IsoDate
  monday: IsoDate
  /** All 7 computed days, Monday first (days outside the segment only for the layout). */
  days: DayComputed[]
  /** Stored entries of the 7 days. */
  entries: (DayEntry | undefined)[]
  /** Visible day columns (subset of days) and their entries. */
  visible: DayComputed[]
  visibleEntries: (DayEntry | undefined)[]
  /** Parallel to `visible`: the column is a day of this segment (else an empty placeholder). */
  visibleInSegment: boolean[]
  /** A weekend column is shown only because it holds data (narrow column). */
  extraWeekend: boolean
  saturdayHasData: boolean
  sundayHasData: boolean
  summary: WeekSummary
  weekAllocations: Allocation[]
  /** Project rows, sorted (most hours first, then added rows). */
  rowIds: string[]
  /** The previous ISO week has hours on active projects ("Like last week" can copy). */
  previousHasHours: boolean
  today: IsoDate
}

export function useWeekModel(segment: WeekSegment): WeekModel {
  const { monday } = segment
  const start = segment.range.from
  const dates = useMemo(
    () => Array.from({ length: LOOKBACK_DAYS + 7 }, (_, i) => addDays(monday, i - LOOKBACK_DAYS)),
    [monday]
  )
  const all = useAppStore(useShallow((s) => dates.map((d) => entryOf(s.data.days, d))))
  const weekAllocations = useAppStore((s) => s.data.weekAllocations[start] ?? NO_ALLOCATIONS)
  const weekDoc = useAppStore((s) => s.data.weekAllocations)
  const ctx = useDayContext()
  const today = useToday()
  const showWeekends = useSettings().ui.showWeekends
  const projectsById = useProjectsById()
  const booked = useBookedIndex()
  const added = useTimesheetUi((s) => s.added[start] ?? NO_IDS)

  // Hours of the previous ISO week (day + week-level), for enabling "Like last week".
  const previousHasHours = useMemo(() => {
    const isActive = (id: string) => projectsById.get(id)?.status === 'active'
    const prevFrom = addDays(monday, -7)
    const weekLevel = Object.entries(weekDoc)
      .filter(([date]) => date >= prevFrom && date < monday)
      .flatMap(([, list]) => list)
    const hours = hoursByProject(all.slice(0, LOOKBACK_DAYS), weekLevel)
    return [...hours.keys()].some(isActive)
  }, [all, weekDoc, monday, projectsById])

  return useMemo(() => {
    const inSegment = (date: IsoDate) => date >= segment.range.from && date <= segment.range.to
    const entries = all.slice(LOOKBACK_DAYS)
    const days = entries.map((e, i) => computeDay(dates[LOOKBACK_DAYS + i], e, ctx))
    const visibleDates = new Set(visibleDays(days, showWeekends, inSegment))
    const visible = days.filter((d) => visibleDates.has(d.date))
    const segIdx = days.flatMap((d, i) => (inSegment(d.date) ? [i] : []))
    const segEntries = segIdx.map((i) => entries[i])
    return {
      segment,
      start,
      monday,
      days,
      entries,
      visible,
      visibleEntries: entries.filter((_, i) => visibleDates.has(days[i].date)),
      visibleInSegment: visible.map((d) => inSegment(d.date)),
      extraWeekend: hasExtraWeekend(days, showWeekends, inSegment),
      saturdayHasData: days[5].hasData && inSegment(days[5].date),
      sundayHasData: days[6].hasData && inSegment(days[6].date),
      summary: summarizeWeek(
        segment,
        segIdx.map((i) => days[i]),
        segEntries,
        weekAllocations,
        booked
      ),
      weekAllocations,
      rowIds: weekRowIds(segEntries, added, projectsById, weekAllocations),
      previousHasHours,
      today
    }
  }, [
    all,
    dates,
    ctx,
    today,
    showWeekends,
    projectsById,
    booked,
    added,
    segment,
    start,
    monday,
    weekAllocations,
    previousHasHours
  ])
}
