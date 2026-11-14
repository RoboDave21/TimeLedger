/**
 * One week of the month, shown as its own card: a single line when
 * collapsed, header and grid when expanded. Memoised and fed by a narrow
 * store subscription (useWeekModel), so typing in one week does not
 * re-render the others.
 */
import { memo } from 'react'
import type { WeekSegment } from '@shared/calendar'
import { useLanguage } from '@renderer/i18n'
import { cx } from '@renderer/ui'
import { weekTitle } from '../logic/weekLabel'
import { toggleWeek } from '../state/timesheetUi'
import { useWeekModel } from './useWeekModel'
import { WeekGrid } from './WeekGrid'
import { WeekHeader } from './WeekHeader'
import { WeekLine } from './WeekLine'
import styles from './WeekSection.module.css'

export interface WeekSectionProps {
  /** The days of the week inside the shown month; keyed by its start date. */
  segment: WeekSegment
  expanded: boolean
  /** "2026-10": the month shown (key of the expanded state). */
  monthKey: string
  colors: ReadonlyMap<string, string>
}

function WeekSectionImpl({ segment, expanded, monthKey, colors }: WeekSectionProps) {
  const model = useWeekModel(segment)
  const lang = useLanguage()
  const { start } = model
  const toggle = (): void => toggleWeek(monthKey, start)
  const current = model.today >= start && model.today <= segment.range.to
  return (
    <section
      className={cx(styles.week, current && styles.current)}
      data-week={start}
      aria-label={weekTitle(lang, segment.monday)}
    >
      {expanded ? (
        <>
          <WeekHeader model={model} current={current} onToggle={toggle} />
          <WeekGrid model={model} colors={colors} />
        </>
      ) : (
        <WeekLine model={model} colors={colors} current={current} onToggle={toggle} />
      )}
    </section>
  )
}

export const WeekSection = memo(WeekSectionImpl)
