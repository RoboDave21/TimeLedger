/**
 * One project in the list: colour dot, name (archived = muted + badge), code, total hours,
 * last used (under the name "Same number as MAG100123 · Merge…" for one SAP
 * project in two spellings, MergeHint; under the receiver, quietly, the spelling SAP had before - "until
 * 03/2025 AG100123" - when there was one; a project without a name leaves the name empty - its receiver is in
 * the Receiver column; screen readers hear "AG... - no name yet"), and quiet row actions (Edit, Archive/Restore, Delete) that show on
 * hover and focus. The row is one keyboard stop (arrow keys move between rows,
 * see ProjectList); the action buttons are reached with the mouse or through
 * the row's context menu (right click, Shift+F10).
 */
import type { MouseEvent } from 'react'
import type { Project } from '@shared/types'
import { ArchiveRestore, Archive, Pencil, Trash2 } from 'lucide-react'
import { isUnnamed } from '@shared/projects'
import { CategoryDot, HoursValue, MergeHint, SpellingLine } from '@renderer/common'
import { useFormat, useT } from '@renderer/i18n'
import { Badge, IconButton, Tooltip, cx } from '@renderer/ui'
import type { DuplicateHint } from '../logic/duplicateHints'
import type { ProjectRow as Row } from '../logic/projectList'
import { CodeText } from './CodeText'
import { MissingCodeMark, SameCodeMark, SameNameMark } from './ProjectMarks'
import styles from './ProjectList.module.css'

export interface ProjectRowProps {
  row: Row
  hint?: DuplicateHint
  /** The project's colour (own or its category's). */
  color?: string
  /** The row that takes Tab focus (roving focus). */
  tabbable: boolean
  onOpen: () => void
  onToggleArchive: () => void
  onDelete: () => void
  /** Opens the merge dialog with the same number in another spelling. */
  onMerge: (partner: Project) => void
  onContextMenu: (e: MouseEvent) => void
  onFocus: () => void
}

export function ProjectRow({
  row,
  hint,
  color,
  tabbable,
  onOpen,
  onToggleArchive,
  onDelete,
  onMerge,
  onContextMenu,
  onFocus
}: ProjectRowProps) {
  const t = useT()
  const fmt = useFormat()
  const { project, totalHc, lastUsed } = row
  const archived = project.status === 'archived'
  const stop = (fn: () => void) => (e: MouseEvent) => {
    e.stopPropagation()
    fn()
  }
  return (
    <tr
      data-row-id={project.id}
      tabIndex={tabbable ? 0 : -1}
      className={cx(styles.row, archived && styles.archived)}
      onClick={onOpen}
      onContextMenu={onContextMenu}
      onFocus={onFocus}
    >
      <td className={styles.nameCell}>
        <CategoryDot color={color} className={styles.dot} />
        {isUnnamed(project) ? (
          <span className="sr-only">{t('ui.projects.unnamedTitle', { code: project.code })}</span>
        ) : (
          <span className={styles.name}>{project.name}</span>
        )}
        {archived && (
          <Badge tone="neutral" icon={Archive} className={styles.badge}>
            {t('projects.archivedBadge')}
          </Badge>
        )}
        {hint && <SameNameMark hint={hint} />}
        {hint && hint.mergeWith.length > 0 && (
          <MergeHint partners={hint.mergeWith} onMerge={onMerge} className={styles.mergeLine} />
        )}
      </td>
      <td className={styles.codeCell}>
        <span className={styles.codeLine}>
          {project.code ? <CodeText code={project.code} /> : <MissingCodeMark />}
          {hint && <SameCodeMark hint={hint} />}
        </span>
        <SpellingLine project={project} />
      </td>
      <td className={styles.numCell}>
        <HoursValue hc={totalHc} zeroText="–" />
      </td>
      <td className={styles.dateCell}>
        {lastUsed ? (
          fmt.dayMonthYear(lastUsed)
        ) : (
          <Tooltip content={t('projects.neverUsedTip')}>
            <span className={styles.never}>{t('projects.neverUsed')}</span>
          </Tooltip>
        )}
      </td>
      <td className={styles.actionsCell}>
        <span className={styles.actions}>
          <IconButton
            size="sm"
            icon={Pencil}
            label={t('projects.actions.edit')}
            tabIndex={-1}
            onClick={stop(onOpen)}
          />
          <IconButton
            size="sm"
            icon={archived ? ArchiveRestore : Archive}
            label={archived ? t('projects.actions.restore') : t('projects.actions.archive')}
            tabIndex={-1}
            onClick={stop(onToggleArchive)}
          />
          <IconButton
            size="sm"
            icon={Trash2}
            label={t('projects.actions.delete')}
            tabIndex={-1}
            onClick={stop(onDelete)}
          />
        </span>
      </td>
    </tr>
  )
}
