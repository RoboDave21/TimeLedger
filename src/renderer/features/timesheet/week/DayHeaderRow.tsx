/**
 * Top row of an expanded week: one DayHeadCell per visible day of the segment
 * (hours of the day, its overtime, mini split bar); days of the neighbouring
 * month are empty placeholders. The label cell names the two numbers of the
 * day cells once ("Worked", "Overtime"), on the same lines.
 */
import type { DayComputed } from '@shared/rules'
import type { DayEntry, IsoDate } from '@shared/types'
import { useSettings } from '@renderer/data'
import { DayHeadCell } from './DayHeadCell'
import { GridRow } from './GridRow'
import { OtherMonthCell } from './OtherMonthCell'
import styles from './DayHeaderRow.module.css'

export interface DayHeaderRowProps {
  visible: DayComputed[]
  visibleEntries: (DayEntry | undefined)[]
  /** Parallel to `visible`: the column is a day of this segment. */
  inSegment: boolean[]
  colClasses: string[]
  colors: ReadonlyMap<string, string>
  today: IsoDate
}

export function DayHeaderRow(p: DayHeaderRowProps) {
  const rules = useSettings().timeRules
  // Same line structure as a day cell, so the captions sit next to the numbers.
  const label = (
    <span className={styles.captions} aria-hidden>
      <span className={styles.titleLine}>&nbsp;</span>
      <span className={styles.caption}>Worked</span>
      <span className={styles.overtimeCaption}>Overtime</span>
    </span>
  )
  return (
    <GridRow label={label} total={<span className={styles.totalHead}>Week</span>}>
      {p.visible.map((d, i) =>
        p.inSegment[i] ? (
          <DayHeadCell
            key={d.date}
            day={d}
            entry={p.visibleEntries[i]}
            colClass={p.colClasses[i]}
            colors={p.colors}
            today={p.today}
            rules={rules}
          />
        ) : (
          <OtherMonthCell key={d.date} className={p.colClasses[i]} header />
        )
      )}
    </GridRow>
  )
}
