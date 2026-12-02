/**
 * Below the project rows: one quiet "Add project" button that opens the
 * project search. The list starts with "Recent" (the five projects or
 * sub-positions used most recently up to this week, not rows yet), then all
 * other projects by category - a project with sub-positions as a heading with
 * its sub-positions below, one of which is picked. Typing filters everything
 * and also finds archived projects (picking one makes it active); "Create
 * project" opens ProjectFormDialog. A new row is UI state until it gets
 * hours; the focus jumps into its most useful cell (today, else the first day
 * with free hours). A new project with sub-positions adds its first one.
 */
import { useMemo, useState } from 'react'
import { Plus } from 'lucide-react'
import { targetKey } from '@shared/projects'
import type { DayComputed } from '@shared/rules'
import { recentTargetKeys } from '@shared/stats'
import type { IsoDate } from '@shared/types'
import { ProjectFormDialog, ProjectPicker } from '@renderer/common'
import { getData } from '@renderer/data'
import { useT } from '@renderer/i18n'
import { focusDateForNewRow } from '../logic/gridNav'
import { pickerRecentIds } from '../logic/weekRows'
import { focusCellSoon } from '../state/gridFocus'
import { addRows, NO_IDS } from '../state/timesheetUi'
import styles from './AddProjectButton.module.css'

/** How far back "Recent" looks (days before the end of the week). */
const RECENT_LOOKBACK_DAYS = 365

/** A project's row key: its first sub-position when it has some, else the project. */
function firstTargetOf(projectId: string): string {
  const project = getData().projects.projects.find((x) => x.id === projectId)
  const sub = project?.subPositions?.[0]
  return sub ? targetKey({ projectId, subPositionId: sub.id }) : projectId
}

export interface AddProjectButtonProps {
  /** Segment start: key of the week's added rows. */
  weekKey: IsoDate
  /** "Recent" looks at the days before this date (the day after the segment). */
  recentBefore: IsoDate
  /** The segment's visible days. */
  visible: DayComputed[]
  today: IsoDate
  /** Projects already shown as rows (excluded from the picker). */
  shownIds: string[]
  /** Instead of adding a week row: what a pick does (the "Whole month" card adds its own row). */
  onAdd?: (key: string) => void
}

export function AddProjectButton(p: AddProjectButtonProps) {
  const [open, setOpen] = useState(false)
  const [createName, setCreateName] = useState<string | null>(null)
  const t = useT()

  // Computed only while the picker is open, so typing in the week stays cheap.
  const recentIds = useMemo(() => {
    if (!open) return NO_IDS
    const recent = recentTargetKeys(getData(), p.recentBefore, RECENT_LOOKBACK_DAYS)
    return pickerRecentIds(recent, p.shownIds)
  }, [open, p.recentBefore, p.shownIds])

  const add = (projectId: string): void => {
    if (p.onAdd) return p.onAdd(projectId)
    addRows(p.weekKey, [projectId])
    const date = focusDateForNewRow(p.visible, p.today)
    if (date) focusCellSoon({ date, projectId })
  }

  return (
    <div className={styles.row}>
      <ProjectPicker
        open={open}
        onOpenChange={setOpen}
        onSelect={add}
        excludeIds={p.shownIds}
        recentIds={recentIds}
        hidePinned
        onCreate={(name) => setCreateName(name)}
        trigger={(props) => (
          <button {...props} type="button" className={styles.button}>
            <Plus size={14} aria-hidden />
            {t('ui.projects.addProject')}
          </button>
        )}
      />
      {createName !== null && (
        <ProjectFormDialog
          initialName={createName}
          onClose={() => setCreateName(null)}
          onSaved={(id) => add(firstTargetOf(id))}
        />
      )}
    </div>
  )
}
