/**
 * One week of a project row in the "Whole month" card: the project's hours
 * in that week (this month's part; day hours plus Whole week), read-only.
 * A click opens the week and lights up the project's Whole week cell there -
 * changing a spread number is normal week editing. The cell flashes after a
 * spread changed it.
 */
import type { WeekSegment } from '@shared/calendar'
import type { Hc } from '@shared/types'
import { HoursValue } from '@renderer/common'
import { useFormat, useLanguage, useT } from '@renderer/i18n'
import { cx } from '@renderer/ui'
import { weekTitle } from '../logic/weekLabel'
import { flashWeekCells, useWeekCellFlash } from '../state/monthCardUi'
import { expandWeek } from '../state/timesheetUi'
import grid from '../week/WeekGrid.module.css'
import styles from './MonthCard.module.css'

export interface MonthWeekCellProps {
  segment: WeekSegment
  targetKey: string
  hc: Hc
  /** "Plant Alpha · Design" (accessible name). */
  name: string
  monthKey: string
}

export function MonthWeekCell({ segment, targetKey, hc, name, monthKey }: MonthWeekCellProps) {
  const start = segment.range.from
  const flash = useWeekCellFlash(start, targetKey)
  const t = useT()
  const fmt = useFormat()
  const lang = useLanguage()
  const week = weekTitle(lang, segment.monday)
  const open = (): void => {
    expandWeek(monthKey, start)
    flashWeekCells(targetKey, [start])
    window.setTimeout(() => {
      document.querySelector(`[data-week="${start}"]`)?.scrollIntoView({ block: 'nearest' })
    }, 50)
  }
  return (
    <div role="gridcell" className={cx(grid.cell, styles.roCell, flash && grid.flash)}>
      <button
        type="button"
        className={cx(grid.cellButton, styles.weekValue)}
        onClick={open}
        aria-label={t('monthCard.weekCell', {
          name,
          week,
          hours: fmt.hours(hc, { trimZeros: true, unit: true })
        })}
      >
        {hc > 0 && <HoursValue hc={hc} trimZeros dimZero={false} />}
      </button>
    </div>
  )
}
