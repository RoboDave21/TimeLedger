/**
 * The project list flow (Import > Project list): the entry until lists are
 * read, then the preview. After a take-over a note says where the new
 * (archived) projects are. Doc: docs/features/project-list-import.md.
 */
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

/** Shown while the taken-over projects exist (gone after undo, back after redo). */
function DoneNote() {
  const t = useT()
  const done = useProjectListUi((s) => s.done)
  const firstId = done?.ids[0]
  const present = useAppStore((s) => s.data.projects.projects.some((p) => p.id === firstId))
  if (!done || !present) return null
  const count = done.ids.length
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
      {count === 1 ? t('projectList.doneBannerOne') : t('projectList.doneBanner', { count })}
    </Banner>
  )
}
