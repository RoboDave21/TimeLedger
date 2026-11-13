/**
 * CSS classes of each day column of a card (today, future, weekend/holiday,
 * selected in the day panel, highlighted after a jump). Computed once per card
 * render and passed to every row, so all cells of a column look alike.
 */
import type { DayComputed } from '@shared/rules'
import type { IsoDate } from '@shared/types'
import { cx } from '@renderer/ui'
import styles from './WeekGrid.module.css'

export function columnClasses(
  visible: readonly DayComputed[],
  today: IsoDate,
  selected: IsoDate | null,
  flash: IsoDate | null
): string[] {
  return visible.map((d) =>
    cx(
      styles.cell,
      (d.isWeekend || d.holiday) && styles.offDay,
      d.date === today && styles.today,
      d.date > today && styles.future,
      d.date === selected && styles.selected,
      d.date === flash && styles.flash
    )
  )
}
