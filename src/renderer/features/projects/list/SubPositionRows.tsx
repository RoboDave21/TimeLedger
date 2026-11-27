/**
 * The sub-positions of a project, as quiet indented rows under its row: name,
 * full receiver (project number muted, ending stressed), hours and last use of
 * that sub-position. Hours still on the project itself (from before it had
 * sub-positions) get a "Without sub-position" row. A sub-position without a
 * name (only its number) is shown fainter, with a tooltip. A click opens the
 * project dialog, where sub-positions are edited; the rows are no Tab stops
 * (the project row is, see ProjectList).
 */
import { fullReceiver, hasSubPositions, isUnnamedSubPosition, targetKey } from '@shared/projects'
import type { ProjectUsage } from '@shared/stats'
import type { Project } from '@shared/types'
import { HoursValue } from '@renderer/common'
import { useFormat, useT } from '@renderer/i18n'
import { cx } from '@renderer/ui'
import list from './ProjectList.module.css'
import styles from './SubPositionRows.module.css'

export interface SubPositionRowsProps {
  project: Project
  /** Usage per target key (`targetUsage`). */
  usage: Map<string, ProjectUsage>
  onOpen: () => void
}

interface SubRow {
  key: string
  name: string
  /** null for the "Without sub-position" row. */
  ending: string | null
  usage?: ProjectUsage
  /** Only its number as name: shown fainter, "AF100001.3.00.05 - no name yet". */
  unnamedTip?: string
}

export function SubPositionRows({ project, usage, onOpen }: SubPositionRowsProps) {
  const t = useT()
  const fmt = useFormat()
  if (!hasSubPositions(project)) return null
  const archived = project.status === 'archived'
  const rows: SubRow[] = (project.subPositions ?? []).map((s) => ({
    key: s.id,
    name: s.name,
    ending: s.ending,
    usage: usage.get(targetKey({ projectId: project.id, subPositionId: s.id })),
    unnamedTip: isUnnamedSubPosition(project, s)
      ? t('ui.projects.unnamedTitle', { code: fullReceiver(project, s) })
      : undefined
  }))
  const own = usage.get(project.id)
  if (own && own.totalHc > 0) {
    rows.push({ key: '', name: t('subPositions.list.withoutSub'), ending: null, usage: own })
  }

  return (
    <>
      {rows.map((r) => (
        <tr
          key={r.key}
          className={cx(list.row, styles.sub, archived && list.archived)}
          onClick={onOpen}
        >
          <td className={list.nameCell}>
            <span
              className={cx(
                list.name,
                styles.name,
                r.ending === null && styles.own,
                r.unnamedTip && styles.unnamed
              )}
              title={r.ending === null ? t('subPositions.list.withoutSubTip') : r.unnamedTip}
            >
              {r.name}
            </span>
          </td>
          <td className={list.codeCell}>
            {r.ending !== null && (
              <span className={styles.receiver}>
                <span className={list.code}>{project.code}</span>
                <span className={styles.ending}>{r.ending}</span>
              </span>
            )}
          </td>
          <td className={list.numCell}>
            <HoursValue hc={r.usage?.totalHc ?? 0} zeroText="–" />
          </td>
          <td className={list.dateCell}>
            {r.usage ? (
              fmt.dayMonthYear(r.usage.lastDate)
            ) : (
              <span className={list.never}>{t('projects.neverUsed')}</span>
            )}
          </td>
          <td className={list.actionsCell} />
        </tr>
      ))}
    </>
  )
}
