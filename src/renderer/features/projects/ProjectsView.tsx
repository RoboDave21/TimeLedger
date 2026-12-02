/**
 * The Projects screen: keeps the list of things hours are booked to tidy.
 * A list grouped by category (search, "Which projects" filter, category
 * filter, sortable), the project dialog for creating and editing, the
 * categories dialog, and the merge dialog for one SAP project in two
 * spellings (AG / MAG, merge/MergeDialog.tsx).
 * Docs: docs/features/projects.md.
 */
import { useEffect, useMemo, useState } from 'react'
import { FolderKanban, Import, Plus, SearchX } from 'lucide-react'
import type { Project } from '@shared/types'
import { goTo, useNav } from '@renderer/app/navStore'
import { ProjectFormDialog } from '@renderer/common'
import { useCategories, useProjectUsage, useProjects, useSettings } from '@renderer/data'
import { useT } from '@renderer/i18n'
import { Button, EmptyState } from '@renderer/ui'
import { CategoriesDialog } from './categories/CategoriesDialog'
import { MergeDialog } from './merge/MergeDialog'
import { ProjectList } from './list/ProjectList'
import { UnnamedLine } from './list/UnnamedLine'
import { UnnamedSubsLine } from './list/UnnamedSubsLine'
import { duplicateHints } from './logic/duplicateHints'
import { activeCategoryKeys } from './logic/categoryFilter'
import { buildProjectGroups } from './logic/projectList'
import { ProjectsTopBar } from './ProjectsTopBar'
import { resetProjectFilters, useProjectsUi } from './state/projectsUi'
import { useProjectCommands } from './useProjectCommands'
import styles from './ProjectsView.module.css'

/** Which project dialog is open: none, a new project, or editing one. */
type FormState = null | { mode: 'new' } | { mode: 'edit'; project: Project }

export function ProjectsView() {
  const t = useT()
  const projects = useProjects()
  const categories = useCategories()
  const usage = useProjectUsage()
  const costCenter = useSettings().profile.costCenter
  const query = useProjectsUi((s) => s.query)
  const filter = useProjectsUi((s) => s.filter)
  const sort = useProjectsUi((s) => s.sort)
  const chosenCategories = useProjectsUi((s) => s.categoryKeys)
  const commands = useProjectCommands()
  const [form, setForm] = useState<FormState>(null)
  const [categoriesOpen, setCategoriesOpen] = useState(false)
  const [merging, setMerging] = useState<{ a: Project; b: Project } | null>(null)
  const params = useNav((s) => s.params)

  // Another screen (Insights) asked to open a project: show its edit dialog.
  useEffect(() => {
    const project = params.projectId && projects.find((p) => p.id === params.projectId)
    if (project) setForm({ mode: 'edit', project })
    // Only `params` (a new object per navigation): later project edits must not reopen it.
  }, [params])

  const categoryKeys = useMemo(
    () => activeCategoryKeys(chosenCategories, categories),
    [chosenCategories, categories]
  )
  const groups = useMemo(
    () => buildProjectGroups({ projects, categories, usage, filter, query, sort, categoryKeys }),
    [projects, categories, usage, filter, query, sort, categoryKeys]
  )
  const hints = useMemo(() => duplicateHints(projects, costCenter), [projects, costCenter])

  const newProject = (): void => setForm({ mode: 'new' })

  let content
  if (projects.length === 0) {
    content = (
      <EmptyState
        icon={FolderKanban}
        title={t('projects.emptyTitle')}
        text={t('projects.emptyText')}
        action={
          <div className={styles.emptyActions}>
            <Button variant="primary" icon={Plus} onClick={newProject}>
              {t('projects.newProject')}
            </Button>
            <Button icon={Import} onClick={() => goTo('import', { section: 'projectList' })}>
              {t('projects.toImport')}
            </Button>
          </div>
        }
      />
    )
  } else if (groups.length === 0) {
    // A category filter on: "No projects in this selection" (the reset clears it too).
    const byCategory = categoryKeys.size > 0
    content = (
      <EmptyState
        icon={SearchX}
        title={t(byCategory ? 'projects.noMatchInSelection' : 'projects.noMatchTitle')}
        text={t(byCategory ? 'projects.noMatchInSelectionText' : 'projects.noMatchText')}
        action={<Button onClick={resetProjectFilters}>{t('projects.showAll')}</Button>}
      />
    )
  } else {
    content = (
      <ProjectList
        groups={groups}
        hints={hints}
        commands={commands}
        onOpen={(project) => setForm({ mode: 'edit', project })}
        onMerge={(a, b) => setMerging({ a, b })}
      />
    )
  }

  return (
    <div className={styles.view}>
      <ProjectsTopBar onNewProject={newProject} onCategories={() => setCategoriesOpen(true)} />
      {projects.length > 0 && <UnnamedLine projects={projects} />}
      {projects.length > 0 && <UnnamedSubsLine projects={projects} />}
      {content}
      {form && (
        <ProjectFormDialog
          project={form.mode === 'edit' ? form.project : undefined}
          mergeWith={form.mode === 'edit' ? hints.get(form.project.id)?.mergeWith : undefined}
          onMerge={(partner) => {
            if (form.mode !== 'edit') return
            setForm(null)
            setMerging({ a: form.project, b: partner })
          }}
          onClose={() => setForm(null)}
        />
      )}
      {merging && (
        <MergeDialog
          a={merging.a}
          b={merging.b}
          commands={commands}
          onClose={() => setMerging(null)}
        />
      )}
      {categoriesOpen && <CategoriesDialog onClose={() => setCategoriesOpen(false)} />}
    </div>
  )
}
