/**
 * One quiet line above the week list that labels the figure columns of the
 * week lines and headers once: Worked, Overtime, On projects, SAP.
 */
import { cx } from '@renderer/ui'
import styles from './WeekLine.module.css'

export function WeekColumnHead() {
  return (
    <div className={cx(styles.line, styles.columnHead)} aria-hidden>
      <span className={styles.hours}>Worked</span>
      <span className={styles.overtime}>Overtime</span>
      <span className={styles.share}>On projects</span>
      <span className={styles.status}>SAP</span>
    </div>
  )
}
