/**
 * CSS classes of each day column of a card (today, future, weekend/holiday,
 * a whole day off in its kind's colour, a day of the neighbouring month,
 * selected in the day panel, highlighted after a jump). Computed once per
 * card render and passed to every row, so all cells of a column look alike.
 */
import type { DayComputed } from '@shared/rules'
import type { DayEntry, IsoDate } from '@shared/types'
import { cx } from '@renderer/ui'
import { wholeDayOffKind } from '../logic/kindTones'
import { kindClass } from './kindTone'
import styles from './WeekGrid.module.css'

export function columnClasses(
  visible: readonly DayComputed[],
  /** Parallel to `visible`: the stored days. */
  entries: readonly (DayEntry | undefined)[],
  /** Parallel to `visible`: the day belongs to this segment (else to the neighbouring month). */
  inSegment: readonly boolean[],
  today: IsoDate,
  selected: IsoDate | null,
  flash: IsoDate | null
): string[] {
  return visible.map((d, i) => {
    const off = wholeDayOffKind(d, entries[i])
    return cx(
      styles.cell,
      !inSegment[i] && styles.otherMonth,
      (d.isWeekend || d.holiday) && styles.offDay,
      off && styles.kindDay,
      off && kindClass(off),
      d.date === today && styles.today,
      d.date > today && styles.future,
      d.date === selected && styles.selected,
      d.date === flash && styles.flash
    )
  })
}
