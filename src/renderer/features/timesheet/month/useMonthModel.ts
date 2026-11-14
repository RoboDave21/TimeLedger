/**
 * Figures of the selected calendar month: its week segments (a week that
 * spans two months appears in both, each time with only that month's days),
 * the month totals for the month panel (the owner's Worked / Target / Absence
 * / Overtime and what will be booked in SAP, week-level hours included), the
 * project colours (ranked by hours in the month) and the state of each
 * segment for choosing which weeks start expanded.
 */
import { useMemo, useRef } from 'react'
import { endOfMonth, toIsoDate, weekSegmentsOfMonth, type WeekSegment } from '@shared/calendar'
import { combineSegments, summarizeSegmentDays, type PeriodSummary } from '@shared/stats'
import type { IsoDate } from '@shared/types'
import { projectColorMap } from '@renderer/common'
import {
  entryOf,
  useAppStore,
  useBookedIndex,
  useRangeComputed,
  useSettings
} from '@renderer/data'
import type { WeekState } from '../logic/expandedWeeks'

export interface MonthModel {
  /** The week segments to show (weekend-only segments without data are left out). */
  segments: WeekSegment[]
  /** Segment starts (keys of the shown weeks), in order. */
  starts: IsoDate[]
  /** First and last day of the calendar month. */
  from: IsoDate
  to: IsoDate
  /** Calendar month: time figures, projects, on projects, rest, share, booked. */
  summary: PeriodSummary
  /** projectId -> CSS colour; same identity while the ranking stays the same. */
  colors: Map<string, string>
  weekStates: WeekState[]
  /** Some Saturday or Sunday of the month holds data (narrow extra columns). */
  weekendData: boolean
  /** Some week segment of the month was changed after booking in SAP (amber mark). */
  changedAfterBooking: boolean
}

const NO_HOURS = new Map<string, number>()

export function useMonthModel(year: number, month: number): MonthModel {
  const segments = useMemo(() => weekSegmentsOfMonth(year, month), [year, month])
  const showWeekends = useSettings().ui.showWeekends
  const from = toIsoDate(year, month, 1)
  const to = endOfMonth(from)
  const range = useMemo(() => ({ from, to }), [from, to])
  const computed = useRangeComputed(range)
  const days = useAppStore((s) => s.data.days)
  const weekDoc = useAppStore((s) => s.data.weekAllocations)
  const booked = useBookedIndex()

  const figures = useMemo(() => {
    const byDate = new Map(computed.map((d) => [d.date, d]))
    const list = segments.map((segment) =>
      summarizeSegmentDays({
        segment,
        days: segment.dates.map((d) => byDate.get(d)!),
        entries: segment.dates.map((d) => entryOf(days, d)),
        weekAllocations: weekDoc[segment.range.from] ?? [],
        booked
      })
    )
    const summary = combineSegments(list)
    // A segment that holds only weekend days (e.g. a month starting on a Sunday)
    // is hidden unless weekends are shown or it holds data.
    const shown = segments.filter((segment) => {
      const segDays = segment.dates.map((d) => byDate.get(d)!)
      return (
        showWeekends ||
        segDays.some((d) => !d.isWeekend || d.hasData) ||
        (weekDoc[segment.range.from]?.length ?? 0) > 0
      )
    })
    const shownStarts = new Set(shown.map((s) => s.range.from))
    const weekStates: WeekState[] = list
      .filter((s) => shownStarts.has(s.segment.range.from))
      .map((s) => ({
        start: s.segment.range.from,
        end: s.segment.range.to,
        workedHc: s.workedHc,
        fullyBooked: s.booking === 'booked'
      }))
    const monthHours = new Map(summary.byProject.map((p) => [p.projectId, p.totalHc]))
    const weekendData = computed.some((d) => d.isWeekend && d.hasData)
    const colors = projectColorMap(monthHours, NO_HOURS)
    const changedAfterBooking = list.some((s) => s.booking === 'changed')
    return { summary, weekStates, weekendData, colors, shown, changedAfterBooking }
  }, [computed, days, weekDoc, booked, segments, showWeekends])
  const starts = useMemo(() => figures.shown.map((s) => s.range.from), [figures.shown])

  // Keep the colour map's identity while nothing changes, so memoised weeks do not re-render.
  const colorsRef = useRef(figures.colors)
  if (!sameMap(colorsRef.current, figures.colors)) colorsRef.current = figures.colors

  return {
    segments: figures.shown,
    starts,
    from,
    to,
    summary: figures.summary,
    colors: colorsRef.current,
    weekStates: figures.weekStates,
    weekendData: figures.weekendData,
    changedAfterBooking: figures.changedAfterBooking
  }
}

function sameMap(a: ReadonlyMap<string, string>, b: ReadonlyMap<string, string>): boolean {
  if (a.size !== b.size) return false
  for (const [k, v] of a) if (b.get(k) !== v) return false
  return true
}
