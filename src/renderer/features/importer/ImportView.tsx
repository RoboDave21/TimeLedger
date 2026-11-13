import { Import } from 'lucide-react'
import { useT } from '@renderer/i18n'
import { EmptyState } from '@renderer/ui'

/** Placeholder until work package 7 builds the Import screen. Replace this file. */
export function ImportView() {
  const t = useT()
  return (
    <EmptyState
      icon={Import}
      title={t('shell.views.import')}
      text={t('shell.placeholders.import')}
    />
  )
}
