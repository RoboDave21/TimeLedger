/**
 * "Time" row: the clock intervals of each day, compactly (one line per
 * interval, home office marked), or the holiday / absence name, or a quiet
 * "Add times" on past working days without data. Click opens the day panel.
 */
import { House } from 'lucide-react'
import type { DayComputed } from '@shared/rules'
import type { DayEntry, IsoDate } from '@shared/types'
import { formatClock } from '@shared/util'
import { cx } from '@renderer/ui'
import { ABSENCE_LABELS } from '../logic/dayTexts'
import { openDayPanel } from '../state/timesheetUi'
import { GridRow } from './GridRow'
import grid from './WeekGrid.module.css'

export interface TimeRowProps {
  visible: DayComputed[]
  visibleEntries: (DayEntry | undefined)[]
  colClasses: string[]
  today: IsoDate
}

/** More lines than this are summarised as "+n more". */
const MAX_LINES = 3

function placeholder(d: DayComputed, today: IsoDate): string | null {
  if (d.absenceType) return ABSENCE_LABELS[d.absenceType]
  if (d.holiday) return d.holiday.name
  if (d.targetHc > 0 && d.date <= today) return 'Add times'
  return null
}

export function TimeRow({ visible, visibleEntries, colClasses, today }: TimeRowProps) {
  return (
    <GridRow label="Time">
      {visible.map((d, i) => {
        const intervals = visibleEntries[i]?.intervals ?? []
        const shown = intervals.slice(0, intervals.length > MAX_LINES ? MAX_LINES - 1 : MAX_LINES)
        const empty = placeholder(d, today)
        return (
          <div key={d.date} role="gridcell" className={colClasses[i]}>
            <button
              type="button"
              className={grid.cellButton}
              onClick={() => openDayPanel(d.date, 'times')}
            >
              {shown.map((iv, j) => (
                <span key={j} className={cx(grid.line, grid.small)}>
                  {iv.kind === 'homeoffice' && <House size={11} aria-label="Home office" />}
                  {formatClock(iv.start)}-{iv.end === null ? '...' : formatClock(iv.end)}
                </span>
              ))}
              {shown.length < intervals.length && (
                <span className={cx(grid.small, grid.muted)}>
                  +{intervals.length - shown.length} more
                </span>
              )}
              {intervals.length === 0 && empty && (
                <span className={cx(grid.small, grid.muted, grid.ellipsis)}>{empty}</span>
              )}
              {intervals.length > 0 && d.absenceType && (
                <span className={cx(grid.small, grid.muted, grid.ellipsis)}>
                  + {ABSENCE_LABELS[d.absenceType]}
                </span>
              )}
            </button>
          </div>
        )
      })}
    </GridRow>
  )
}
