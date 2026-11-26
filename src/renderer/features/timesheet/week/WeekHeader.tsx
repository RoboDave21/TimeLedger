/**
 * Header line of an expanded week: chevron, "Week 40", the segment's real
 * date range (the clickable part that collapses it); "this week" for the
 * current week (a split week shows the other month's days in its grid, so it
 * needs no link to its other part); the over-assignment badge when
 * the segment has more hours on projects than worked; the week's booked
 * state in SAP ("Booked in SAP", "Partly booked · 4.5 h not yet", amber
 * "Changed after booking · rebook in SAP"; with `speak` it says that changes
 * must be rebooked - BookingState); the week menu. When the header is too
 * full it drops, in this order, the addition after "·", the state's word
 * (icon only) and "this week" (useFit). The week's
 * figures (worked, overtime, share) stand in the grid's Total column.
 */
import { useRef } from 'react'
import { ChevronRight } from 'lucide-react'
import { useLanguage, useT } from '@renderer/i18n'
import { cx } from '@renderer/ui'
import { segmentRangeLabel, weekTitle } from '../logic/weekLabel'
import { BookingState } from './BookingState'
import { OverBadge } from './OverBadge'
import { tooFull, useFit } from './useFit'
import type { WeekModel } from './useWeekModel'
import { WeekMenu } from './WeekMenu'
import styles from './WeekLine.module.css'

export interface WeekHeaderProps {
  model: WeekModel
  /** The week contains today. */
  current: boolean
  /** The focus is in a cell of this week (a booked week then says changes must be rebooked). */
  speak: boolean
  onToggle: () => void
}

export function WeekHeader({ model, current, speak, onToggle }: WeekHeaderProps) {
  const { monday, summary } = model
  const lang = useLanguage()
  const t = useT()
  const title = weekTitle(lang, monday)
  const range = segmentRangeLabel(lang, model.segment, model.saturdayHasData, model.sundayHasData)
  const main = useRef<HTMLSpanElement>(null)
  useFit(main, 3, (el) => tooFull(el))
  return (
    <div className={cx(styles.line, styles.open)}>
      <button
        type="button"
        className={cx(styles.cells, styles.cellsTitle)}
        aria-expanded
        aria-label={t('timesheet.week.collapse', { week: title })}
        onClick={onToggle}
      >
        <ChevronRight size={16} className={styles.chevron} aria-hidden />
        <span className={styles.title}>{title}</span>
        <span className={styles.range}>{range}</span>
      </button>
      <span ref={main} className={styles.headerMain}>
        {current && <span className={styles.thisWeek}>{t('timesheet.week.thisWeek')}</span>}
        {summary.overAssignedHc > 0 && (
          <OverBadge hc={summary.overAssignedHc} className={styles.headerBadge} />
        )}
        <BookingState
          status={summary.booking}
          details={model.booking}
          start={model.start}
          form="header"
          speak={speak}
        />
        <span className={styles.actions}>
          <WeekMenu segment={model.segment} range={range} />
        </span>
      </span>
    </div>
  )
}
