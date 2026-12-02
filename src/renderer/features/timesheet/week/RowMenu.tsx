/**
 * The "⋯" row menu that week rows and rows of the "Whole month" card share
 * (owner's rule: similar places behave the same): Change project... (F2),
 * Edit project, the fills, Clear row and Remove row. The caller says what
 * each entry does in its place (a week segment or the whole month); an entry
 * without an action is left out (the month card has no "Fill the rest of
 * every day"). Shown on hover / keyboard focus of the row (ProjectRow.module.css).
 */
import { ArrowLeftRight, MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import { goTo } from '@renderer/app/navStore'
import { useT } from '@renderer/i18n'
import { DropdownMenu, IconButton, type MenuEntry } from '@renderer/ui'
import styles from './ProjectRow.module.css'

export interface RowMenuProps {
  /** "Plant Alpha · Design" (the menu's accessible name). */
  name: string
  /** The row's project (undefined: unknown - "Edit project" is disabled). */
  projectId: string | undefined
  onChangeProject: () => void
  /** "Fill the rest of every day"; left out when not given. */
  onFillEveryDay?: () => void
  onFillAsWeek: () => void
  onClear: () => void
  /** Nothing to clear. */
  clearDisabled: boolean
  onRemove: () => void
  /** The row cannot be removed (it is shown only for the other month's days). */
  removeDisabled?: boolean
}

export function RowMenu(p: RowMenuProps) {
  const t = useT()
  const fills: MenuEntry[] = [
    ...(p.onFillEveryDay
      ? [{ label: t('timesheet.row.fillEveryDay'), onSelect: p.onFillEveryDay }]
      : []),
    { label: t('timesheet.row.fillAsWeek'), onSelect: p.onFillAsWeek }
  ]
  const items: MenuEntry[] = [
    {
      label: t('timesheet.swap.menu'),
      icon: ArrowLeftRight,
      shortcut: 'F2',
      onSelect: p.onChangeProject
    },
    {
      // The project's page with its edit dialog (e.g. to add a missing name); Back returns here.
      label: t('timesheet.row.editProject'),
      icon: Pencil,
      disabled: !p.projectId,
      onSelect: () => p.projectId && goTo('projects', { projectId: p.projectId })
    },
    { type: 'separator' },
    ...fills,
    { label: t('timesheet.row.clearRow'), disabled: p.clearDisabled, onSelect: p.onClear },
    { type: 'separator' },
    {
      label: t('rowMenu.remove'),
      icon: Trash2,
      tone: 'danger',
      disabled: p.removeDisabled,
      onSelect: p.onRemove
    }
  ]
  return (
    <span className={styles.actions}>
      <DropdownMenu
        aria-label={t('timesheet.row.actionsLabel', { name: p.name })}
        items={items}
        trigger={(props) => (
          <IconButton
            {...props}
            icon={MoreHorizontal}
            size="sm"
            label={t('timesheet.row.actions')}
          />
        )}
      />
    </span>
  )
}
