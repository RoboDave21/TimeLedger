/**
 * The Insights model of a period, memoised on the parts of the data it reads
 * (days, week-level hours, projects, settings, holidays, flextime
 * adjustments), so unrelated changes such as SAP bookings do not recompute it.
 */
import { useMemo } from 'react'
import { useAppStore, useToday } from '@renderer/data'
import { buildInsights, type InsightsModel } from './logic/insightsModel'
import type { InsightsPeriod } from './logic/period'

export function useInsightsModel(period: InsightsPeriod): InsightsModel | null {
  const data = useAppStore((s) => s.data)
  const today = useToday()
  const { days, weekAllocations, projects, settings, holidays, adjustments } = data
  const { from, to } = period.range
  const kind = period.kind
  return useMemo(
    () => buildInsights(data, { kind, range: { from, to } }, today),
    // `data` itself changes with every edit; list only what the model reads.
    [days, weekAllocations, projects, settings, holidays, adjustments, kind, from, to, today]
  )
}
