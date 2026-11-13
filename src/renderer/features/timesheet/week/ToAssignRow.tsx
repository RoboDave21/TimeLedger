/**
 * "To assign" row: the unassigned hours of each day (amber; click to give
 * them all to one project), a quiet check when the day is complete, or red
 * "x.xx over" when more is allocated than worked.
 */
import { Check } from 'lucide-react'
import type { DayComputed } from '@shared/rules'
import type { Hc } from '@shared/types'
import { fillRemaining } from '@renderer/data'
import { HoursValue, ProjectPicker } from '@renderer/common'
import { cx } from '@renderer/ui'
import { dayName } from '../logic/weekLabel'
import { focusCellSoon } from '../state/gridFocus'
import { GridRow } from './GridRow'
import grid from './WeekGrid.module.css'
import styles from './ToAssignRow.module.css'

export interface ToAssignRowProps {
  visible: DayComputed[]
  colClasses: string[]
  unassignedHc: Hc
  overAllocatedHc: Hc
  /** Offered first in the picker: projects of this week, then recently used ones. */
  recentIds: string[]
}

function Over({ hc }: { hc: Hc }) {
  return (
    <span className={styles.over}>
      <HoursValue hc={hc} tone="danger" /> over
    </span>
  )
}

export function ToAssignRow(p: ToAssignRowProps) {
  const total =
    p.overAllocatedHc > 0 && p.unassignedHc === 0 ? (
      <Over hc={p.overAllocatedHc} />
    ) : (
      <HoursValue
        hc={p.unassignedHc}
        tone={p.unassignedHc > 0 ? 'warning' : undefined}
        zeroText=""
      />
    )
  return (
    <GridRow label="To assign" total={total}>
      {p.visible.map((d, i) => {
        let content = null
        if (d.overAllocatedHc > 0) content = <Over hc={d.overAllocatedHc} />
        else if (d.unassignedHc > 0) {
          content = (
            <ProjectPicker
              recentIds={p.recentIds}
              placement="bottom-end"
              onSelect={(projectId) => {
                fillRemaining(d.date, projectId)
                // The amber button disappears; continue in the cell that got the hours.
                focusCellSoon({ date: d.date, projectId })
              }}
              placeholder="Assign the rest to..."
              trigger={(t) => (
                <button
                  {...t}
                  type="button"
                  className={cx(grid.cellButton, styles.open)}
                  aria-label={`${dayName(d.date)}: assign the remaining hours to a project`}
                >
                  <HoursValue hc={d.unassignedHc} tone="warning" />
                </button>
              )}
            />
          )
        } else if (d.workedHc > 0) {
          content = <Check size={14} className={styles.done} aria-label="All assigned" />
        }
        return (
          <div key={d.date} role="gridcell" className={p.colClasses[i]}>
            {content}
          </div>
        )
      })}
    </GridRow>
  )
}
