/**
 * Last row of a week card: "Add project" opens the project picker. The picked
 * project becomes a row of this week (UI state until it has hours) and the
 * focus jumps into its most useful cell. "Create project" opens the dialog.
 */
import { useState } from 'react'
import { Plus } from 'lucide-react'
import type { DayComputed } from '@shared/rules'
import type { IsoDate } from '@shared/types'
import { ProjectFormDialog, ProjectPicker } from '@renderer/common'
import { focusDateForNewRow } from '../logic/gridNav'
import { focusCellSoon } from '../state/gridFocus'
import { addRows } from '../state/timesheetUi'
import grid from './WeekGrid.module.css'
import styles from './AddProjectRow.module.css'

export interface AddProjectRowProps {
  monday: IsoDate
  visible: DayComputed[]
  today: IsoDate
  /** Projects already shown in the card. */
  excludeIds: string[]
  recentIds: string[]
}

export function AddProjectRow({
  monday,
  visible,
  today,
  excludeIds,
  recentIds
}: AddProjectRowProps) {
  const [createName, setCreateName] = useState<string | null>(null)

  const add = (projectId: string): void => {
    addRows(monday, [projectId])
    const date = focusDateForNewRow(visible, today)
    if (date) focusCellSoon({ date, projectId })
  }

  return (
    <div role="row" className={`${grid.row} ${styles.row}`}>
      <div role="rowheader" className={grid.label}>
        <ProjectPicker
          onSelect={add}
          excludeIds={excludeIds}
          recentIds={recentIds}
          onCreate={(name) => setCreateName(name)}
          trigger={(t) => (
            <button {...t} type="button" className={styles.trigger}>
              <Plus size={14} aria-hidden />
              Add project
            </button>
          )}
        />
      </div>
      {createName !== null && (
        <ProjectFormDialog
          initialName={createName}
          onClose={() => setCreateName(null)}
          onSaved={add}
        />
      )}
    </div>
  )
}
