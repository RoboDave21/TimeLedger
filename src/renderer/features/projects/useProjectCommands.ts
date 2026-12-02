/**
 * Archive / restore / delete a project and merge two spellings of one SAP
 * project, with the feedback the Projects screen gives: a toast with Undo
 * after each change, and for a project that hours or
 * bookings refer to an explanation why it cannot be deleted (offering Archive).
 */
import type { MergeChoices } from '@shared/projects'
import type { Project } from '@shared/types'
import {
  deleteProject,
  getData,
  isProjectReferenced,
  mergeProjectPair,
  setProjectStatus,
  undo
} from '@renderer/data'
import { useT } from '@renderer/i18n'
import { confirm, toast } from '@renderer/ui'
import { projectName } from '@shared/projects'

export interface ProjectCommands {
  archive: (project: Project) => void
  restore: (project: Project) => void
  remove: (project: Project) => Promise<void>
  /** Merges two projects (one SAP project in two spellings); false when nothing changed. */
  merge: (a: Project, b: Project, choices: MergeChoices) => boolean
}

export function useProjectCommands(): ProjectCommands {
  const t = useT()
  const undoAction = { label: t('projects.undo'), onClick: () => void undo() }

  const archive = (project: Project): void => {
    if (setProjectStatus(project.id, 'archived'))
      toast.info(t('projects.archived', { name: projectName(project) }), { action: undoAction })
  }

  const restore = (project: Project): void => {
    if (setProjectStatus(project.id, 'active'))
      toast.info(t('projects.restored', { name: projectName(project) }), { action: undoAction })
  }

  const remove = async (project: Project): Promise<void> => {
    if (!isProjectReferenced(getData(), project.id)) {
      if (deleteProject(project.id))
        toast.info(t('projects.deleted', { name: projectName(project) }), { action: undoAction })
      return
    }
    const title = t('projects.cannotDeleteTitle', { name: projectName(project) })
    if (project.status === 'archived') {
      await confirm({
        title,
        message: t('projects.cannotDeleteArchived'),
        confirmLabel: t('common.ok')
      })
      return
    }
    const ok = await confirm({
      title,
      message: t('projects.cannotDeleteText'),
      confirmLabel: t('projects.archiveInstead'),
      cancelLabel: t('common.cancel')
    })
    if (ok) archive(project)
  }

  const merge = (a: Project, b: Project, choices: MergeChoices): boolean => {
    const keptId = mergeProjectPair(a.id, b.id, choices)
    const kept = keptId ? getData().projects.projects.find((p) => p.id === keptId) : undefined
    if (!kept) return false
    toast.info(t('projects.merge.done', { name: projectName(kept) }), { action: undoAction })
    return true
  }

  return { archive, restore, remove, merge }
}
