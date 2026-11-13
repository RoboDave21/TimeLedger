import { FolderKanban } from 'lucide-react'
import { useT } from '@renderer/i18n'
import { EmptyState } from '@renderer/ui'

/** Placeholder until work package 5 builds the Projects screen. Replace this file. */
export function ProjectsView() {
  const t = useT()
  return (
    <EmptyState
      icon={FolderKanban}
      title={t('shell.views.projects')}
      text={t('shell.placeholders.projects')}
    />
  )
}
