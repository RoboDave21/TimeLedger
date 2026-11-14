/**
 * Title of the selected month ("October 2026", "Weeks 40 - 44") with one
 * toggle: "Expand all" while at least one week is collapsed, else "Collapse all".
 */
import { ChevronsDownUp, ChevronsUpDown } from 'lucide-react'
import type { WeekSegment } from '@shared/calendar'
import { useLanguage, useT } from '@renderer/i18n'
import { Button } from '@renderer/ui'
import { monthTitle, monthWeeksLabel } from '../logic/weekLabel'
import styles from './MonthHeader.module.css'

export interface MonthHeaderProps {
  year: number
  month: number
  /** The week segments listed below (their first and last week are named). */
  segments: readonly WeekSegment[]
  /** At least one week of the month is collapsed. */
  anyCollapsed: boolean
  onExpandAll: () => void
  onCollapseAll: () => void
}

export function MonthHeader(p: MonthHeaderProps) {
  const lang = useLanguage()
  const t = useT()
  return (
    <header className={styles.header}>
      <h2 className={styles.title}>{monthTitle(lang, p.year, p.month)}</h2>
      <span className={styles.weeks}>{monthWeeksLabel(lang, p.segments)}</span>
      <span className={styles.actions}>
        {p.anyCollapsed ? (
          <Button size="sm" variant="ghost" icon={ChevronsUpDown} onClick={p.onExpandAll}>
            {t('timesheet.month.expandAll')}
          </Button>
        ) : (
          <Button size="sm" variant="ghost" icon={ChevronsDownUp} onClick={p.onCollapseAll}>
            {t('timesheet.month.collapseAll')}
          </Button>
        )}
      </span>
    </header>
  )
}
