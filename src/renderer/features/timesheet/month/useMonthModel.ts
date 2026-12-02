/**
 * Figures of the selected calendar month: its week segments (a week that
 * spans two months appears in both, each time with only that month's days),
 * the month totals for the month panel (the owner's Worked / Target / Absence
 * / Overtime and what will be booked in SAP, week-level hours included), the
 * project colours (stable, see useProjectColors), the state of each
 * segment for choosing which weeks start expanded, and the month's
 * uncredited time (work outside the frame time, not credited) and its days
 * that keep SAP's value where SAP credited differently. The summaries of the
 * shown segments feed the "Whole month" card.
 */
import { useMemo } from 'react'
import {
  addDays,
  endOfMonth,
  mondayOf,
  toIsoDate,
  weekSegmentsOfMonth,
  type WeekSegment
} from '@shared/calendar'
import {
  collectSapDifferences,
  collectManualCredits,
  collectUncredited,
  combineSegments,
  type ManualCreditSummary,
  type PeriodSummary,
  type SapDifferenceSummary,
  type UncreditedSummary
} from '@shared/stats'
import type { IsoDate } from '@shared/types'
import { useProjectColors } from '@renderer/common'
import { isSegmentShown } from '../logic/shownSegments'
import { summarizeWeek, type WeekSummary } from '../logic/weekSummary'
import {
  entryOf,
  useAppStore,
  useBookedIndex,
  useDayContext,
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
  /** projectId -> CSS colour (stable per project); same identity while no colour changes. */
  colors: ReadonlyMap<string, string>
  weekStates: WeekState[]
  /**
   * Some Saturday or Sunday of the month's weeks holds data - the days of a
   * neighbouring month shown in a split week included (narrow extra columns).
   */
  weekendData: boolean
  /** Summaries of the shown week segments (parallel to `segments`; the "Whole month" card: also vacation days, off weeks). */
  segmentSummaries: WeekSummary[]
  /** Starts of the shown week segments changed after booking in SAP (amber label). */
  changedWeeks: IsoDate[]
  /** Work outside the frame time that was not credited, per day (empty: nothing cut). */
  uncredited: UncreditedSummary
  /** Days that keep SAP's value where it differs from the rules (empty: none). */
  sapDiffs: SapDifferenceSummary
  /** Days with time credited by hand (empty: none). */
  manualCredits: ManualCreditSummary
}

export function useMonthModel(year: number, month: number): MonthModel {
  const segments = useMemo(() => weekSegmentsOfMonth(year, month), [year, month])
  const showWeekends = useSettings().ui.showWeekends
  const from = toIsoDate(year, month, 1)
  const to = endOfMonth(from)
  // Whole weeks: a split week also shows days of the neighbouring months.
  const range = useMemo(() => ({ from: mondayOf(from), to: addDays(mondayOf(to), 6) }), [from, to])
  const weeksComputed = useRangeComputed(range)
  const computed = useMemo(
    () => weeksComputed.filter((d) => d.date >= from && d.date <= to),
    [weeksComputed, from, to]
  )
  const days = useAppStore((s) => s.data.days)
  const weekDoc = useAppStore((s) => s.data.weekAllocations)
  const booked = useBookedIndex()
  const colors = useProjectColors()
  const ctx = useDayContext()

  const figures = useMemo(() => {
    const byDate = new Map(computed.map((d) => [d.date, d]))
    const list = segments.map((segment) =>
      summarizeWeek(
        segment,
        segment.dates.map((d) => byDate.get(d)!),
        segment.dates.map((d) => entryOf(days, d)),
        weekDoc[segment.range.from] ?? [],
        booked
      )
    )
    const summary = combineSegments(list)
    const shown = segments.filter((segment, i) =>
      isSegmentShown(
        segment.dates.map((d) => byDate.get(d)!),
        list[i],
        weekDoc[segment.range.from]?.length ?? 0,
        showWeekends
      )
    )
    const shownStarts = new Set(shown.map((s) => s.range.from))
    const weekStates: WeekState[] = list
      .filter((s) => shownStarts.has(s.segment.range.from))
      .map((s) => ({
        start: s.segment.range.from,
        end: s.segment.range.to,
        workedHc: s.workedHc,
        fullyBooked: s.booking === 'booked'
      }))
    const weekendData = weeksComputed.some((d) => d.isWeekend && d.hasData)
    const shownSummaries = list.filter((s) => shownStarts.has(s.segment.range.from))
    const changedWeeks = list
      .filter((s) => s.booking === 'changed' && shownStarts.has(s.segment.range.from))
      .map((s) => s.segment.range.from)
    const uncredited = collectUncredited(computed, (d) => entryOf(days, d)?.intervals ?? [])
    const sapDiffs = collectSapDifferences(computed, (d) => entryOf(days, d), ctx)
    const manualCredits = collectManualCredits(computed)
    return {
      summary,
      weekStates,
      weekendData,
      shown,
      shownSummaries,
      changedWeeks,
      uncredited,
      sapDiffs,
      manualCredits
    }
  }, [computed, weeksComputed, days, weekDoc, booked, segments, showWeekends, ctx])
  const starts = useMemo(() => figures.shown.map((s) => s.range.from), [figures.shown])

  return {
    segments: figures.shown,
    starts,
    from,
    to,
    summary: figures.summary,
    colors,
    weekStates: figures.weekStates,
    weekendData: figures.weekendData,
    segmentSummaries: figures.shownSummaries,
    changedWeeks: figures.changedWeeks,
    uncredited: figures.uncredited,
    sapDiffs: figures.sapDiffs,
    manualCredits: figures.manualCredits
  }
}
