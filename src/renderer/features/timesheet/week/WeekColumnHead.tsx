/**
 * One quiet line above the week list that labels the figure columns of the
 * week lines and headers once: Worked, Overtime, On projects, SAP.
 */
import { useT } from '@renderer/i18n'
import { cx } from '@renderer/ui'
import styles from './WeekLine.module.css'

export function WeekColumnHead() {
  const t = useT()
  return (
    <div className={cx(styles.line, styles.columnHead)} aria-hidden>
      <span className={styles.hours}>{t('timesheet.figures.worked')}</span>
      <span className={styles.overtime}>{t('timesheet.figures.overtime')}</span>
      <span className={styles.share}>{t('timesheet.figures.onProjects')}</span>
      <span className={styles.status}>{t('timesheet.figures.sap')}</span>
    </div>
  )
}
