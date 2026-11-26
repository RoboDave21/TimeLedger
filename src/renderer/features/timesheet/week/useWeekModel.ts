/**
 * Everything one week segment shows, computed from a narrow store
 * subscription: the week reads only its own 7 entries and the week-level
 * allocations, so editing one day re-renders at most the weeks
 * that include that day. A split week also shows the days of the
 * neighbouring month (fully editable, but not part of this segment's sums);
 * their "fill the rest" is capped by the rest of their own segment.
 * The rest row shows each day's open rest: what is left after the week-level
 * hours of the day's own part covered what they cover (@shared/stats
 * weekCover - display only, nothing is stored on the days).
 */
import { useMemo } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { segmentBookingStatusOf, type DayBookingStatus } from '@shared/booking'
import { addDays, otherSegmentOf, type WeekSegment } from '@shared/calendar'
import { computeDay, type DayComputed } from '@shared/rules'
import type { WeekCover } from '@shared/stats'
import type { Allocation, DayEntry, Hc, IsoDate } from '@shared/types'
import {
  entryOf,
  useAppStore,
  useBookedIndex,
  useDayContext,
  useProjectsById,
  useSettings,
  useToday
} from '@renderer/data'
import { weekBookingDetails, type WeekBookingDetails } from '../logic/weekBooking'
import { partCover, partRestHc, restCapsHc, shownCover } from '../logic/splitWeek'
import { hasExtraWeekend, visibleDays } from '../logic/visibleDays'
import { weekRowIds } from '../logic/weekRows'
import { summarizeWeek, type WeekSummary } from '../logic/weekSummary'
import { NO_IDS, useTimesheetUi } from '../state/timesheetUi'

const NO_ALLOCATIONS: Allocation[] = []

export interface WeekModel {
  segment: WeekSegment
  /** Segment start: the key of this week in the UI state and in weekAllocations. */
  start: IsoDate
  monday: IsoDate
  /** All 7 computed days, Monday first (days outside the segment belong to the neighbouring month). */
  days: DayComputed[]
  /** Stored entries of the 7 days. */
  entries: (DayEntry | undefined)[]
  /** Visible day columns (subset of days) and their entries. */
  visible: DayComputed[]
  visibleEntries: (DayEntry | undefined)[]
  /** Parallel to `visible`: the column is a day of this segment (else of the neighbouring month). */
  visibleInSegment: boolean[]
  /** Parallel to `visible`: the rest of the segment the day belongs to (caps "fill the rest"). */
  restCapHc: Hc[]
  /** Parallel to `visible`: the day's rest still open after its part's week-level hours covered it. */
  openHc: Hc[]
  /** Parallel to `visible`: hours of the day's rest covered by its part's week-level hours. */
  coveredHc: Hc[]
  /** This segment's cover (its open rest in total, week-level hours beyond it). */
  cover: WeekCover
  /** A weekend column is shown only because it holds data (narrow column). */
  extraWeekend: boolean
  saturdayHasData: boolean
  sundayHasData: boolean
  summary: WeekSummary
  /** What lies behind the segment's booked state (summary.booking): hours, open and changed cells. */
  booking: WeekBookingDetails
  /** Booked state of the other part of a split week ('none' when not split). */
  otherBooking: DayBookingStatus
  weekAllocations: Allocation[]
  /** Project rows, sorted (most hours first, then added rows). */
  rowIds: string[]
  today: IsoDate
}

export function useWeekModel(segment: WeekSegment): WeekModel {
  const { monday } = segment
  const start = segment.range.from
  const dates = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(monday, i)), [monday])
  const all = useAppStore(useShallow((s) => dates.map((d) => entryOf(s.data.days, d))))
  const weekAllocations = useAppStore((s) => s.data.weekAllocations[start] ?? NO_ALLOCATIONS)
  const other = useMemo(() => otherSegmentOf(segment), [segment])
  const otherAllocations = useAppStore((s) =>
    other ? (s.data.weekAllocations[other.range.from] ?? NO_ALLOCATIONS) : NO_ALLOCATIONS
  )
  const ctx = useDayContext()
  const today = useToday()
  const showWeekends = useSettings().ui.showWeekends
  const projectsById = useProjectsById()
  const booked = useBookedIndex()
  const added = useTimesheetUi((s) => s.added[start] ?? NO_IDS)

  return useMemo(() => {
    const inSegment = (date: IsoDate) => date >= segment.range.from && date <= segment.range.to
    const entries = all
    const days = entries.map((e, i) => computeDay(dates[i], e, ctx))
    const visibleDates = new Set(visibleDays(days, showWeekends))
    const visible = days.filter((d) => visibleDates.has(d.date))
    const visibleEntries = entries.filter((_, i) => visibleDates.has(days[i].date))
    const visibleInSegment = visible.map((d) => inSegment(d.date))
    const segIdx = days.flatMap((d, i) => (inSegment(d.date) ? [i] : []))
    const segEntries = segIdx.map((i) => entries[i])
    const summary = summarizeWeek(
      segment,
      segIdx.map((i) => days[i]),
      segEntries,
      weekAllocations,
      booked
    )
    const booking = weekBookingDetails(start, segment.dates, segEntries, weekAllocations, booked)
    const otherBooking = other
      ? segmentBookingStatusOf(
          other.range.from,
          other.dates,
          other.dates.map((d) => entries[dates.indexOf(d)]),
          otherAllocations,
          booked
        )
      : 'none'
    const otherRestHc = other ? partRestHc(other, days, entries, otherAllocations) : 0
    const cover = partCover(segment, days, weekAllocations)
    const parts = [{ part: segment, cover }]
    if (other) parts.push({ part: other, cover: partCover(other, days, otherAllocations) })
    const shown = shownCover(
      visible.map((d) => d.date),
      parts
    )
    return {
      segment,
      start,
      monday,
      days,
      entries,
      visible,
      visibleEntries,
      visibleInSegment,
      restCapHc: restCapsHc(visibleInSegment, summary.restHc, otherRestHc),
      openHc: shown.openHc,
      coveredHc: shown.coveredHc,
      cover,
      extraWeekend: hasExtraWeekend(days, showWeekends),
      saturdayHasData: days[5].hasData && inSegment(days[5].date),
      sundayHasData: days[6].hasData && inSegment(days[6].date),
      summary,
      booking,
      otherBooking,
      weekAllocations,
      // Rows: projects with hours on any shown day (the other month's too).
      rowIds: weekRowIds(visibleEntries, added, projectsById, weekAllocations),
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
    other,
    otherAllocations
  ])
}
