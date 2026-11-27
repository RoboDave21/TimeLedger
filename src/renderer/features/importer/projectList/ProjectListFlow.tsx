/**
 * The project list flow (Import > Project list): the entry until lists are
 * read, then the preview. After a take-over a note says where the new
 * (archived) projects are and how many projects got their name. Doc: docs/features/project-list-import.md.
 */
import { isUnnamed } from '@shared/projects'
import { goTo } from '@renderer/app/navStore'
import { useAppStore } from '@renderer/data'
import { useT } from '@renderer/i18n'
import { Banner, Button } from '@renderer/ui'
import { setProjectListDone, useProjectListUi } from '../state/projectListUi'
import { ProjectListEntry } from './ProjectListEntry'
import { ProjectListPreview } from './ProjectListPreview'

export function ProjectListFlow() {
  const list = useProjectListUi((s) => s.list)
  if (list.status === 'ready')
    return (
      <ProjectListPreview
        lists={list.lists}
        categories={list.categories}
        subPositions={list.subPositions}
      />
    )
  return (
    <>
      <DoneNote />
      <ProjectListEntry />
    </>
  )
}

/**
 * Shown while the taken-over projects exist, or (only names given) while the
 * first named project still has its name: gone after undo, back after redo.
 */
function DoneNote() {
  const t = useT()
  const done = useProjectListUi((s) => s.done)
  const firstId = done?.ids[0]
  const firstNamed = done?.named[0]
  const present = useAppStore((s) =>
    s.data.projects.projects.some((p) =>
      firstId !== undefined ? p.id === firstId : p.id === firstNamed && !isUnnamed(p)
    )
  )
  if (!done || !present) return null
  const count = done.ids.length
  const named = done.named.length
  const parts: string[] = []
  if (count > 0)
    parts.push(
      count === 1 ? t('projectList.doneBannerOne') : t('projectList.doneBanner', { count })
    )
  if (named > 0)
    parts.push(
      named === 1 ? t('projectList.doneNamedOne') : t('projectList.doneNamed', { count: named })
    )
  return (
    <Banner
      tone="success"
      onDismiss={() => setProjectListDone(null)}
      action={
        <Button size="sm" variant="secondary" onClick={() => goTo('projects')}>
          {t('projectList.openProjects')}
        </Button>
      }
    >
      {parts.join(' ')}
    </Banner>
  )
}
