/**
 * Everything the "Whole month" card shows: one row per target with its hours
 * in each shown week segment of the month (this month's part of a split
 * week) and the month total (@shared/stats monthTargetHours), rows added in
 * the card that have no hours yet, and per week what the spread needs (free
 * rest, worked and target hours, booked in SAP) - `spreadWeeksFor` adds a
 * target's Whole week hours. The card stores nothing of its own.
 */
import { useMemo } from 'react'
import { splitTargetKey } from '@shared/projects'
import { monthTargetHours, type MonthTargetHours, type SpreadWeek } from '@shared/stats'
import { entryOf, useAppStore, useProjectsById } from '@renderer/data'
import type { MonthModel } from '../month/useMonthModel'
import { useMonthCardUi } from '../state/monthCardUi'

const NO_KEYS: string[] = []

export interface MonthCardModel {
  /** Rows with hours, most first, then the added ones (all hours 0). */
  rows: MonthTargetHours[]
  /** Parallel to the month's shown segments: what the spread needs, without a target's hours. */
  weeks: Omit<SpreadWeek, 'weekHc'>[]
  /** The weeks with a target's Whole week hours (`planMonthSpread`). */
  spreadWeeksFor: (row: MonthTargetHours) => SpreadWeek[]
}

export function useMonthCardModel(model: MonthModel, monthKey: string): MonthCardModel {
  const days = useAppStore((s) => s.data.days)
  const weekDoc = useAppStore((s) => s.data.weekAllocations)
  const projectsById = useProjectsById()
  const added = useMonthCardUi((s) => s.added[monthKey] ?? NO_KEYS)
  const { segments, segmentSummaries } = model

  return useMemo(() => {
    const withHours = monthTargetHours(
      segments.map((s) => ({ start: s.range.from, dates: s.dates })),
      (date) => entryOf(days, date),
      (start) => weekDoc[start] ?? []
    )
    const known = new Set(withHours.map((r) => r.key))
    const empty = (key: string): MonthTargetHours => {
      const zeros = segments.map(() => 0)
      return { key, dayHc: zeros, weekHc: zeros, segmentHc: zeros, totalHc: 0 }
    }
    const extra = added
      .filter((key) => !known.has(key) && projectsById.has(splitTargetKey(key).projectId))
      .map(empty)
    const weeks = segmentSummaries.map((s) => ({
      start: s.segment.range.from,
      restHc: s.restHc,
      workedHc: s.workedHc,
      targetHc: s.targetHc,
      dayCount: s.segment.dates.length,
      booked: s.booking !== 'none'
    }))
    return {
      rows: [...withHours, ...extra],
      weeks,
      spreadWeeksFor: (row) => weeks.map((w, i) => ({ ...w, weekHc: row.weekHc[i] ?? 0 }))
    }
  }, [segments, segmentSummaries, days, weekDoc, added, projectsById])
}
