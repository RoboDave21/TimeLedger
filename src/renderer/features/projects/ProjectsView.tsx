import { FolderKanban } from 'lucide-react'
import { EmptyState } from '@renderer/ui'

/** Placeholder until work package 5 builds the Projects screen. Replace this file. */
export function ProjectsView() {
  return (
    <EmptyState
      icon={FolderKanban}
      title="Projects"
      text="Manage projects and categories: SAP codes, pinned projects, archive what is finished."
    />
  )
}
