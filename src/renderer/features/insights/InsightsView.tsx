import { ChartColumn } from 'lucide-react'
import { EmptyState } from '@renderer/ui'

/** Placeholder until work package 6 builds the Insights screen. Replace this file. */
export function InsightsView() {
  return (
    <EmptyState
      icon={ChartColumn}
      title="Insights"
      text="Totals, trends, flextime and vacation over time, and where your hours went."
    />
  )
}
