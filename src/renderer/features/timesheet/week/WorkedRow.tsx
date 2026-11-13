/**
 * "Worked" row: credited hours per day with the target as a quiet second
 * value. A small marker explains when the rules (break, frame time) or a
 * manual override changed the result.
 */
import { Info, PenLine } from 'lucide-react'
import type { DayComputed } from '@shared/rules'
import type { Hc, IsoDate } from '@shared/types'
import { HoursValue } from '@renderer/common'
import { Tooltip } from '@renderer/ui'
import { workedExplanation } from '../logic/dayTexts'
import { openDayPanel } from '../state/timesheetUi'
import { GridRow } from './GridRow'
import grid from './WeekGrid.module.css'
import styles from './WorkedRow.module.css'

export interface WorkedRowProps {
  visible: DayComputed[]
  colClasses: string[]
  today: IsoDate
  workedHc: Hc
  targetHc: Hc
}

export function WorkedRow({ visible, colClasses, today, workedHc, targetHc }: WorkedRowProps) {
  return (
    <GridRow
      label="Worked"
      total={
        <span className={styles.value}>
          <HoursValue hc={workedHc} />
          <span className={styles.target}>
            / <HoursValue hc={targetHc} dimZero={false} />
          </span>
        </span>
      }
    >
      {visible.map((d, i) => {
        const explanation = workedExplanation(d)
        const showWorked = d.workedHc > 0 || (d.date <= today && d.targetHc > 0)
        return (
          <div key={d.date} role="gridcell" className={colClasses[i]}>
            <button type="button" className={grid.cellButton} onClick={() => openDayPanel(d.date)}>
              <span className={styles.value}>
                {explanation && (
                  <Tooltip content={explanation}>
                    {d.isOverridden ? (
                      <PenLine size={12} className={styles.marker} aria-label={explanation} />
                    ) : (
                      <Info size={12} className={styles.marker} aria-label={explanation} />
                    )}
                  </Tooltip>
                )}
                {showWorked && <HoursValue hc={d.workedHc} />}
                {d.targetHc > 0 && (
                  <span className={styles.target}>
                    / <HoursValue hc={d.targetHc} dimZero={false} />
                  </span>
                )}
              </span>
            </button>
          </div>
        )
      })}
    </GridRow>
  )
}
