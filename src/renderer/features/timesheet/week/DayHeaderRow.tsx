/**
 * Top row of an expanded week: one DayHeadCell per visible day (hours of the
 * day, its overtime, mini split bar). The label cell names the two numbers
 * of the day cells once ("Worked", "Overtime"), on the same lines.
 */
import type { DayComputed } from '@shared/rules'
import type { DayEntry, IsoDate } from '@shared/types'
import { useSettings } from '@renderer/data'
import { DayHeadCell } from './DayHeadCell'
import { GridRow } from './GridRow'
import styles from './DayHeaderRow.module.css'

export interface DayHeaderRowProps {
  visible: DayComputed[]
  visibleEntries: (DayEntry | undefined)[]
  colClasses: string[]
  colors: ReadonlyMap<string, string>
  /** Month (1..12) the week belongs to; other days are shown as "30 Sep". */
  month: number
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
      {p.visible.map((d, i) => (
        <DayHeadCell
          key={d.date}
          day={d}
          entry={p.visibleEntries[i]}
          colClass={p.colClasses[i]}
          colors={p.colors}
          month={p.month}
          today={p.today}
          rules={rules}
        />
      ))}
    </GridRow>
  )
}
