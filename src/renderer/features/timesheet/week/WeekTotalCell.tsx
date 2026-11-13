/**
 * The week column of a project row: the project's week-level hours for the
 * segment (hours for the week as a whole, without a day; never spread over
 * the days). Clearing it removes them. Enter / arrow up and down move
 * between the week cells of the segment.
 */
import type { KeyboardEvent } from 'react'
import type { Hc, IsoDate } from '@shared/types'
import { formatHc } from '@shared/util'
import { HoursInput } from '@renderer/ui'
import styles from './HoursCell.module.css'

/** Week-level hours may be larger than a day (7 x 24 h). */
const MAX_WEEK_HC: Hc = 7 * 2400

export interface WeekTotalCellProps {
  /** Segment start. */
  weekKey: IsoDate
  projectId: string
  name: string
  /** The project's week-level hours. */
  totalHc: Hc
  /** Week-level hours already booked in SAP. */
  bookedHc: Hc
  onCommit: (hc: Hc) => void
}

function moveTotal(from: HTMLInputElement, weekKey: IsoDate, step: 1 | -1): void {
  const all = [...document.querySelectorAll<HTMLInputElement>(`input[data-total^="${weekKey}|"]`)]
  all[all.indexOf(from) + step]?.focus()
}

export function WeekTotalCell(p: WeekTotalCellProps) {
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>): void => {
    if (e.ctrlKey || e.altKey || e.metaKey) return
    if (e.key === 'Enter' || e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const up = e.key === 'ArrowUp' || (e.key === 'Enter' && e.shiftKey)
      moveTotal(e.currentTarget, p.weekKey, up ? -1 : 1)
    }
  }
  const booked = p.bookedHc > 0 ? ` - booked ${formatHc(p.bookedHc, { trimZeros: true })} h` : ''
  return (
    <div className={styles.totalWrap}>
      <HoursInput
        size="sm"
        trimZeros
        maxHc={MAX_WEEK_HC}
        value={p.totalHc > 0 ? p.totalHc : null}
        onCommit={(v) => p.onCommit(v ?? 0)}
        onKeyDown={onKeyDown}
        aria-label={`${p.name}, hours for the week as a whole`}
        title={`Hours for the week as a whole (not tied to a day)${booked}`}
        data-total={`${p.weekKey}|${p.projectId}`}
        className={styles.totalInput}
      />
    </div>
  )
}
