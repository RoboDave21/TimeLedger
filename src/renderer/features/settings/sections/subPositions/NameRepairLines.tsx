/**
 * Quiet lines of one list in Settings > Sub-positions, one per list entry
 * whose ending some projects of the list have still without a name (only
 * their number, e.g. created by the SAP bookings import while the list was
 * empty): "12 projects have the sub-position .3.00.05 still without a name"
 * with 'Take over "Construction"' (one undo step, a toast). Real names the
 * user gave are never touched (`nameRepairs` in @shared/projects).
 */
import { Tag } from 'lucide-react'
import { nameRepairs } from '@shared/projects'
import type { SubPositionKind } from '@shared/types'
import { repairSubPositionNames, undo, useProjects, useSettings } from '@renderer/data'
import { useT } from '@renderer/i18n'
import { Button, toast } from '@renderer/ui'
import styles from './SubPositions.module.css'

export function NameRepairLines({ kind }: { kind: SubPositionKind }) {
  const t = useT()
  const settings = useSettings().subPositions
  const projects = useProjects()
  const repairs = nameRepairs(projects, settings, kind.id)
  if (repairs.length === 0) return null

  const repair = (entryId: string, name: string, ending: string): void => {
    const count = repairSubPositionNames(kind.id, entryId)
    if (count === 0) return
    const text =
      count === 1
        ? t('subPositions.settings.repairedOne', { name, ending })
        : t('subPositions.settings.repairedMany', { name, ending, count })
    toast.success(text, { action: { label: t('projects.undo'), onClick: () => void undo() } })
  }

  return (
    <>
      {repairs.map(({ entry, projectIds }) => (
        <div key={entry.id} className={styles.missing} role="status">
          <Tag size={16} aria-hidden className={styles.missingIcon} />
          <span className={styles.missingText}>
            {projectIds.length === 1
              ? t('subPositions.settings.repairOne', { ending: entry.ending })
              : t('subPositions.settings.repairMany', {
                  count: projectIds.length,
                  ending: entry.ending
                })}
          </span>
          <Button size="sm" onClick={() => repair(entry.id, entry.name, entry.ending)}>
            {t('subPositions.settings.repairApply', { name: entry.name })}
          </Button>
        </div>
      ))}
    </>
  )
}
