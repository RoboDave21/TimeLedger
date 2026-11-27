/**
 * Asked in place under a list entry just added in Settings > Sub-positions:
 * "Also add it to your 37 existing AF projects?" with "Add to all" / "Only
 * for new projects". Counts the projects of the list that have sub-positions
 * but not this ending (archived ones too, said in the question when there
 * are some); projects without any sub-positions have their own line
 * (GiveDefaultsLine). Nothing to ask: nothing shown. "Add to all" is one undo
 * step with a toast.
 */
import { projectsLackingEnding } from '@shared/projects'
import type { SubPositionTemplate } from '@shared/types'
import { addEntryToProjects, undo, useProjects, useSettings } from '@renderer/data'
import { useT } from '@renderer/i18n'
import { Button, toast } from '@renderer/ui'
import styles from './SubPositions.module.css'

interface Props {
  kindId: string
  entry: SubPositionTemplate
  /** The list's first receiver beginning ("AF"). */
  prefix: string
  onDone: () => void
}

export function AddToProjectsQuestion({ kindId, entry, prefix, onDone }: Props) {
  const t = useT()
  const settings = useSettings().subPositions
  const projects = useProjects()
  const lacking = projectsLackingEnding(projects, settings, kindId, entry.ending)
  if (lacking.length === 0) return null
  const archived = lacking.filter((p) => p.status === 'archived').length
  const count = lacking.length
  const question =
    count === 1
      ? t('subPositions.settings.askAllOne', { prefix })
      : archived > 0
        ? t('subPositions.settings.askAllArchived', { count, prefix, archived })
        : t('subPositions.settings.askAll', { count, prefix })

  const addAll = (): void => {
    const added = addEntryToProjects(kindId, entry.id)
    onDone()
    if (added === 0) return
    const text =
      added === 1
        ? t('subPositions.settings.addedOne', { name: entry.name })
        : t('subPositions.settings.addedMany', { name: entry.name, count: added })
    toast.success(text, { action: { label: t('projects.undo'), onClick: () => void undo() } })
  }

  return (
    <div className={styles.ask} role="group" aria-label={question}>
      <span className={styles.askText}>{question}</span>
      <span className={styles.askButtons}>
        <Button size="sm" variant="primary" onClick={addAll}>
          {t('subPositions.settings.addAll')}
        </Button>
        <Button size="sm" variant="secondary" onClick={onDone}>
          {t('subPositions.settings.onlyNew')}
        </Button>
      </span>
    </div>
  )
}
