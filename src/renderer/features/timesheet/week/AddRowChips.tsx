/**
 * Below the project rows: chips that add a project to the week ("+ Tool
 * Library") for pinned and recently used projects, plus "Other project..."
 * which opens the picker (with "Create project" -> ProjectFormDialog). A new
 * row is UI state until it gets hours; the focus jumps into its most useful
 * cell (today, else the first day with free hours).
 */
import { useState } from 'react'
import { Plus, Search } from 'lucide-react'
import type { DayComputed } from '@shared/rules'
import type { IsoDate, Project } from '@shared/types'
import { ProjectFormDialog, ProjectPicker } from '@renderer/common'
import { focusDateForNewRow } from '../logic/gridNav'
import { focusCellSoon } from '../state/gridFocus'
import { addRows } from '../state/timesheetUi'
import styles from './AddRowChips.module.css'

export interface AddRowChipsProps {
  monday: IsoDate
  visible: DayComputed[]
  today: IsoDate
  chipIds: string[]
  projectsById: ReadonlyMap<string, Project>
  /** Projects already shown as rows (excluded from the picker). */
  shownIds: string[]
  recentIds: string[]
}

export function AddRowChips(p: AddRowChipsProps) {
  const [createName, setCreateName] = useState<string | null>(null)

  const add = (projectId: string): void => {
    addRows(p.monday, [projectId])
    const date = focusDateForNewRow(p.visible, p.today)
    if (date) focusCellSoon({ date, projectId })
  }

  return (
    <div className={styles.row} role="group" aria-label="Add a project to this week">
      {p.chipIds.map((id) => {
        const project = p.projectsById.get(id)
        if (!project) return null
        return (
          <button
            key={id}
            type="button"
            className={styles.chip}
            onClick={() => add(id)}
            title={`${project.name} ${project.code}`.trim()}
          >
            <Plus size={12} aria-hidden />
            <span className={styles.chipText}>{project.name}</span>
          </button>
        )
      })}
      <ProjectPicker
        onSelect={add}
        excludeIds={p.shownIds}
        recentIds={p.recentIds}
        onCreate={(name) => setCreateName(name)}
        trigger={(t) => (
          <button {...t} type="button" className={styles.chip}>
            <Search size={12} aria-hidden />
            Other project...
          </button>
        )}
      />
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
