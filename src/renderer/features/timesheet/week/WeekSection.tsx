/**
 * One week of the month: a single line when collapsed, header and grid when
 * expanded. Memoised and fed by a narrow store subscription (useWeekModel),
 * so typing in one week does not re-render the others.
 */
import { memo } from 'react'
import type { IsoDate } from '@shared/types'
import { cx } from '@renderer/ui'
import { weekTitle } from '../logic/weekLabel'
import { toggleWeek } from '../state/timesheetUi'
import { useWeekModel } from './useWeekModel'
import { WeekGrid } from './WeekGrid'
import { WeekHeader } from './WeekHeader'
import { WeekLine } from './WeekLine'
import styles from './WeekSection.module.css'

export interface WeekSectionProps {
  monday: IsoDate
  expanded: boolean
  /** "2026-10": the month the week belongs to (key of the expanded state). */
  monthKey: string
  month: number
  colors: ReadonlyMap<string, string>
}

function WeekSectionImpl({ monday, expanded, monthKey, month, colors }: WeekSectionProps) {
  const model = useWeekModel(monday)
  const toggle = (): void => toggleWeek(monthKey, monday)
  const isCurrent = model.today >= monday && model.today <= model.days[6].date
  return (
    <section
      className={cx(styles.week, expanded && styles.expanded, isCurrent && styles.current)}
      data-week={monday}
      aria-label={weekTitle(monday)}
    >
      {expanded ? (
        <>
          <WeekHeader model={model} onToggle={toggle} />
          <WeekGrid model={model} colors={colors} month={month} />
        </>
      ) : (
        <WeekLine model={model} colors={colors} onToggle={toggle} />
      )}
    </section>
  )
}

export const WeekSection = memo(WeekSectionImpl)
