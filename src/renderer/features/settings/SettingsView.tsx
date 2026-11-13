import { Settings } from 'lucide-react'
import { useT } from '@renderer/i18n'
import { EmptyState } from '@renderer/ui'

/** Placeholder until work package 6 builds the Settings screen. Replace this file. */
export function SettingsView() {
  const t = useT()
  return (
    <EmptyState
      icon={Settings}
      title={t('shell.views.settings')}
      text={t('shell.placeholders.settings')}
    />
  )
}
