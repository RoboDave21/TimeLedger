/** Title of the selected month ("October 2026", "Weeks 40 - 44") with Expand all / Collapse all. */
import { ChevronsDownUp, ChevronsUpDown } from 'lucide-react'
import { Button } from '@renderer/ui'
import { monthTitle, monthWeeksLabel } from '../logic/weekLabel'
import styles from './MonthHeader.module.css'

export interface MonthHeaderProps {
  year: number
  month: number
  allExpanded: boolean
  noneExpanded: boolean
  onExpandAll: () => void
  onCollapseAll: () => void
}

export function MonthHeader(p: MonthHeaderProps) {
  return (
    <header className={styles.header}>
      <h2 className={styles.title}>{monthTitle(p.year, p.month)}</h2>
      <span className={styles.weeks}>{monthWeeksLabel(p.year, p.month)}</span>
      <span className={styles.actions}>
        <Button
          size="sm"
          variant="ghost"
          icon={ChevronsUpDown}
          disabled={p.allExpanded}
          onClick={p.onExpandAll}
        >
          Expand all
        </Button>
        <Button
          size="sm"
          variant="ghost"
          icon={ChevronsDownUp}
          disabled={p.noneExpanded}
          onClick={p.onCollapseAll}
        >
          Collapse all
        </Button>
      </span>
    </header>
  )
}
