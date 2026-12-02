/**
 * The project table: sortable column headings, one collapsible group per
 * category, the rows. Keyboard: Up/Down/Home/End move between rows, Enter
 * opens the project, Delete deletes (or explains why not), Shift+F10 or the
 * context-menu key opens the row menu (with "Merge with MAG100123…" for one
 * SAP project in two spellings). Left/Right on a group heading collapses
 * or expands it. A project's sub-positions follow its row (SubPositionRows).
 * A long group draws its first rows and "Show all" (MoreRowsRow).
 */
import {
  Fragment,
  useMemo,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent
} from 'react'
import { Archive, ArchiveRestore, Merge, Pencil, Trash2 } from 'lucide-react'
import { fullReceiver, spellingsOf } from '@shared/projects'
import type { Project } from '@shared/types'
import { earlierLine, useProjectColors } from '@renderer/common'
import { useTargetUsage } from '@renderer/data'
import { useFormat, useT } from '@renderer/i18n'
import { useContextMenu, type MenuEntry } from '@renderer/ui'
import type { DuplicateHint } from '../logic/duplicateHints'
import { shownRows, visibleRowIds, type ProjectGroup } from '../logic/projectList'
import { showAllRows, toggleGroup, useProjectsUi } from '../state/projectsUi'
import type { ProjectCommands } from '../useProjectCommands'
import { GroupHeader } from './GroupHeader'
import { ListHeader } from './ListHeader'
import { MoreRowsRow } from './MoreRowsRow'
import { ProjectRow } from './ProjectRow'
import { SubPositionRows } from './SubPositionRows'
import styles from './ProjectList.module.css'

export interface ProjectListProps {
  groups: ProjectGroup[]
  hints: Map<string, DuplicateHint>
  commands: ProjectCommands
  onOpen: (project: Project) => void
  /** Opens the merge dialog for two spellings of one SAP project. */
  onMerge: (project: Project, partner: Project) => void
}

export function ProjectList({ groups, hints, commands, onOpen, onMerge }: ProjectListProps) {
  const t = useT()
  const colors = useProjectColors()
  const collapsed = useProjectsUi((s) => s.collapsed)
  const showAll = useProjectsUi((s) => s.showAll)
  const ctx = useContextMenu()
  const targetUsage = useTargetUsage()
  const ids = useMemo(() => visibleRowIds(groups, collapsed, showAll), [groups, collapsed, showAll])
  const [focusId, setFocusId] = useState<string | null>(null)
  const tabbableId = focusId && ids.includes(focusId) ? focusId : ids[0]
  const fmt = useFormat()
  // The code column gets room for the longest receiver shown, sub-positions too, and
  // the quiet "until 10/2026 AG100150.010" line (smaller type: 11 of 12 px; see .colCode).
  const codeChars = useMemo(
    () =>
      Math.max(
        0,
        ...groups.flatMap((g) =>
          g.rows.flatMap((r) => [
            r.project.code.length,
            Math.ceil(((earlierLine(fmt, t, spellingsOf(r.project)) ?? '').length * 11) / 12),
            ...(r.project.subPositions ?? []).map((s) => fullReceiver(r.project, s).length)
          ])
        )
      ),
    [groups, fmt, t]
  )
  const byId = useMemo(
    () => new Map(groups.flatMap((g) => g.rows.map((r) => [r.project.id, r.project]))),
    [groups]
  )

  const toggleArchive = (p: Project): void =>
    p.status === 'archived' ? commands.restore(p) : commands.archive(p)

  const menuItems = (p: Project): MenuEntry[] => [
    { label: t('projects.actions.edit'), icon: Pencil, onSelect: () => onOpen(p) },
    p.status === 'archived'
      ? {
          label: t('projects.actions.restore'),
          icon: ArchiveRestore,
          onSelect: () => commands.restore(p)
        }
      : {
          label: t('projects.actions.archive'),
          icon: Archive,
          onSelect: () => commands.archive(p)
        },
    ...(hints.get(p.id)?.mergeWith ?? []).map(
      (partner): MenuEntry => ({
        label: t('projects.merge.menu', { code: partner.code }),
        icon: Merge,
        onSelect: () => onMerge(p, partner)
      })
    ),
    { type: 'separator' },
    {
      label: t('projects.actions.delete'),
      icon: Trash2,
      tone: 'danger',
      onSelect: () => void commands.remove(p)
    }
  ]

  const focusRow = (id: string | undefined): void => {
    if (!id) return
    setFocusId(id)
    document.querySelector<HTMLElement>(`[data-row-id="${CSS.escape(id)}"]`)?.focus()
  }

  const onKeyDown = (e: KeyboardEvent<HTMLTableElement>): void => {
    const rowEl = e.target as HTMLElement
    const id = rowEl.dataset.rowId
    if (!id) return
    const project = byId.get(id)
    const index = ids.indexOf(id)
    if (!project) return
    let handled = true
    if (e.key === 'ArrowDown') focusRow(ids[index + 1])
    else if (e.key === 'ArrowUp') focusRow(ids[index - 1])
    else if (e.key === 'Home') focusRow(ids[0])
    else if (e.key === 'End') focusRow(ids[ids.length - 1])
    else if (e.key === 'Enter') onOpen(project)
    else if (e.key === 'Delete') void commands.remove(project)
    else if (e.key === 'ContextMenu' || (e.key === 'F10' && e.shiftKey)) {
      const r = rowEl.getBoundingClientRect()
      const at = { clientX: r.left + 24, clientY: r.bottom, preventDefault: () => undefined }
      ctx.open(at as unknown as MouseEvent, menuItems(project))
    } else handled = false
    if (handled) e.preventDefault()
  }

  return (
    <>
      <table
        className={styles.table}
        style={{ '--code-chars': codeChars } as CSSProperties}
        aria-label={t('projects.listLabel')}
        onKeyDown={onKeyDown}
      >
        <colgroup>
          <col />
          <col className={styles.colCode} />
          <col className={styles.colHours} />
          <col className={styles.colDate} />
          <col className={styles.colActions} />
        </colgroup>
        <ListHeader />
        {groups.map((g) => {
          const key = g.categoryId ?? ''
          const open = !collapsed.has(key)
          const rows = shownRows(g, showAll)
          return (
            <tbody key={key}>
              <GroupHeader group={g} open={open} onToggle={() => toggleGroup(key)} />
              {open &&
                rows.map((row) => (
                  <Fragment key={row.project.id}>
                    <ProjectRow
                      row={row}
                      hint={hints.get(row.project.id)}
                      color={colors.get(row.project.id)}
                      tabbable={row.project.id === tabbableId}
                      onFocus={() => setFocusId(row.project.id)}
                      onOpen={() => onOpen(row.project)}
                      onToggleArchive={() => toggleArchive(row.project)}
                      onDelete={() => void commands.remove(row.project)}
                      onMerge={(partner) => onMerge(row.project, partner)}
                      onContextMenu={(e) => ctx.open(e, menuItems(row.project))}
                    />
                    <SubPositionRows
                      project={row.project}
                      usage={targetUsage}
                      onOpen={() => onOpen(row.project)}
                    />
                  </Fragment>
                ))}
              {open && rows.length < g.rows.length && (
                <MoreRowsRow
                  shown={rows.length}
                  total={g.rows.length}
                  onShowAll={() => showAllRows(key)}
                />
              )}
            </tbody>
          )
        })}
      </table>
      {ctx.menu}
    </>
  )
}
