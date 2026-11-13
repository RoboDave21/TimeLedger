/**
 * Header line of an expanded week: chevron, "Week 40", the segment's real
 * date range (the clickable part that collapses it); for a week split by the
 * month boundary a quiet link to its other part ("28 - 30 Sep in September");
 * the over-assignment badge when the segment has more hours on projects than
 * worked; "Like last week", the week menu and the SAP booking state. The
 * week's figures (worked, overtime, share) stand in the grid's header rows.
 */
import { ChevronRight } from 'lucide-react'
import { goTo } from '@renderer/app/navStore'
import { useLanguage, useT } from '@renderer/i18n'
import { cx } from '@renderer/ui'
import { otherHalf, segmentRangeLabel, weekTitle } from '../logic/weekLabel'
import { BookingMark } from './BookingMark'
import { LikeLastWeekButton } from './LikeLastWeekButton'
import { OverBadge } from './OverBadge'
import type { WeekModel } from './useWeekModel'
import { WeekMenu } from './WeekMenu'
import styles from './WeekLine.module.css'

export interface WeekHeaderProps {
  model: WeekModel
  onToggle: () => void
}

export function WeekHeader({ model, onToggle }: WeekHeaderProps) {
  const { monday, summary } = model
  const lang = useLanguage()
  const t = useT()
  const title = weekTitle(lang, monday)
  const half = otherHalf(lang, model.segment)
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
        <span className={styles.range}>
          {segmentRangeLabel(lang, model.segment, model.saturdayHasData, model.sundayHasData)}
        </span>
      </button>
      <span className={styles.headerMain}>
        {half && (
          <button
            type="button"
            className={styles.link}
            onClick={() => goTo('timesheet', { date: half.from })}
          >
            {half.label}
          </button>
        )}
        {summary.overAssignedHc > 0 && <OverBadge hc={summary.overAssignedHc} />}
        <span className={styles.actions}>
          <LikeLastWeekButton model={model} />
          <WeekMenu segment={model.segment} />
        </span>
      </span>
      <span className={styles.status}>
        <BookingMark status={summary.booking} showNone={summary.assignedHc > 0} />
      </span>
    </div>
  )
}
