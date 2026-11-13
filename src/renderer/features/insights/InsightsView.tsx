import { ChartColumn } from 'lucide-react'
import { useT } from '@renderer/i18n'
import { EmptyState } from '@renderer/ui'

/** Placeholder until work package 6 builds the Insights screen. Replace this file. */
export function InsightsView() {
  const t = useT()
  return (
    <EmptyState
      icon={ChartColumn}
      title={t('shell.views.insights')}
      text={t('shell.placeholders.insights')}
    />
  )
}
