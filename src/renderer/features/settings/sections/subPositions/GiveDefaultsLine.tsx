/**
 * The quiet line of a kind in Settings > Sub-positions: "4 of your AF
 * projects have no sub-positions yet" with "Give them these sub-positions"
 * (one undo step, a toast with Undo). Shown only when there are such projects
 * and the kind has default sub-positions.
 */
import { Layers } from 'lucide-react'
import { projectsWithoutSubPositions } from '@shared/projects'
import type { SubPositionKind } from '@shared/types'
import { giveDefaultSubPositions, undo, useProjects, useSettings } from '@renderer/data'
import { useT } from '@renderer/i18n'
import { Button, toast } from '@renderer/ui'
import styles from './SubPositions.module.css'

export function GiveDefaultsLine({ kind, kindName }: { kind: SubPositionKind; kindName: string }) {
  const t = useT()
  const settings = useSettings().subPositions
  const projects = useProjects()
  const missing = projectsWithoutSubPositions(projects, settings, kind.id).length
  if (missing === 0 || kind.defaults.length === 0) return null

  const give = (): void => {
    const count = giveDefaultSubPositions(kind.id)
    if (count === 0) return
    const text =
      count === 1
        ? t('subPositions.settings.givenOne')
        : t('subPositions.settings.givenMany', { count })
    toast.success(text, { action: { label: t('projects.undo'), onClick: () => void undo() } })
  }

  return (
    <div className={styles.missing} role="status">
      <Layers size={16} aria-hidden className={styles.missingIcon} />
      <span className={styles.missingText}>
        {missing === 1
          ? t('subPositions.settings.missingOne', { kind: kindName })
          : t('subPositions.settings.missingMany', { count: missing, kind: kindName })}
      </span>
      <Button size="sm" onClick={give}>
        {t('subPositions.settings.give')}
      </Button>
    </div>
  )
}
