/**
 * Figures of the selected month: its weeks (by the Thursday rule), the
 * calendar-month totals for the month panel (what will be booked in SAP, and
 * worked / target / overtime),
 * the project colours (ranked by hours in the calendar month) and the state
 * of each week for choosing which weeks start expanded.
 */
import { useMemo, useRef } from 'react'
import {
  addDays,
  endOfMonth,
  maxDate,
  minDate,
  startOfMonth,
  toIsoDate,
  weeksOfMonth
} from '@shared/calendar'
import { summarizeAllocations, type AllocationSummary } from '@shared/stats'
import type { IsoDate } from '@shared/types'
import { projectColorMap } from '@renderer/common'
import { entryOf, useAppStore, useBookedIndex, useRangeComputed } from '@renderer/data'
import type { WeekState } from '../logic/expandedWeeks'
import { monthTime, type MonthTime } from '../logic/monthTime'
import { hoursByProject } from '../logic/weekRows'

export interface MonthModel {
  mondays: IsoDate[]
  /** First and last day of the calendar month. */
  from: IsoDate
  to: IsoDate
  /** Calendar month: projects, on projects, rest, share, booked. */
  summary: AllocationSummary
  /** Calendar month: worked, target, overtime (days with time data). */
  time: MonthTime
  /** projectId -> CSS colour; same identity while the ranking stays the same. */
  colors: Map<string, string>
  weekStates: WeekState[]
  /** Some Saturday or Sunday of the shown weeks holds data (narrow extra columns). */
  weekendData: boolean
}

export function useMonthModel(year: number, month: number): MonthModel {
  const mondays = useMemo(() => weeksOfMonth(year, month), [year, month])
  const from = toIsoDate(year, month, 1)
  const to = endOfMonth(from)
  const range = useMemo(
    () => ({
      from: minDate(mondays[0], startOfMonth(from)),
      to: maxDate(addDays(mondays[mondays.length - 1], 6), to)
    }),
    [mondays, from, to]
  )
  const computed = useRangeComputed(range)
  const days = useAppStore((s) => s.data.days)
  const booked = useBookedIndex()

  const figures = useMemo(() => {
    const entries = computed.map((d) => entryOf(days, d.date))
    const inMonth = computed.map((d) => d.date >= from && d.date <= to)
    const monthDays = computed.filter((_, i) => inMonth[i])
    const summary = summarizeAllocations(
      monthDays,
      entries.filter((_, i) => inMonth[i]),
      booked
    )
    const time = monthTime(monthDays)
    const weekStates = mondays.map((monday) => {
      const i = computed.findIndex((d) => d.date === monday)
      const week = summarizeAllocations(computed.slice(i, i + 7), entries.slice(i, i + 7), booked)
      return { monday, workedHc: week.workedHc, fullyBooked: week.fullyBooked }
    })
    const weekStart = computed.findIndex((d) => d.date === mondays[0])
    const weekHours = hoursByProject(entries.slice(weekStart, weekStart + mondays.length * 7))
    const monthHours = new Map(summary.byProject.map((p) => [p.projectId, p.hc]))
    const weekendData = computed
      .slice(weekStart, weekStart + mondays.length * 7)
      .some((d) => d.isWeekend && d.hasData)
    const colors = projectColorMap(monthHours, weekHours)
    return { summary, time, weekStates, weekendData, colors }
  }, [computed, days, booked, from, to, mondays])

  // Keep the colour map's identity while nothing changes, so memoised weeks do not re-render.
  const colorsRef = useRef(figures.colors)
  if (!sameMap(colorsRef.current, figures.colors)) colorsRef.current = figures.colors

  return {
    mondays,
    from,
    to,
    summary: figures.summary,
    time: figures.time,
    colors: colorsRef.current,
    weekStates: figures.weekStates,
    weekendData: figures.weekendData
  }
}

function sameMap(a: ReadonlyMap<string, string>, b: ReadonlyMap<string, string>): boolean {
  if (a.size !== b.size) return false
  for (const [k, v] of a) if (b.get(k) !== v) return false
  return true
}
