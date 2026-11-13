/**
 * Header line of an expanded week: chevron, "Week 43", date range, the share
 * on projects, the booking state, "Like last week" and the week menu. Worked
 * vs target and the flextime change of the week are in the tooltip only.
 */
import { ChevronRight } from 'lucide-react'
import { formatHc } from '@shared/util'
import { cx, Tooltip } from '@renderer/ui'
import { weekRangeLabel, weekTitle } from '../logic/weekLabel'
import { BookingMark } from './BookingMark'
import { LikeLastWeekButton } from './LikeLastWeekButton'
import type { WeekModel } from './useWeekModel'
import { WeekMenu } from './WeekMenu'
import styles from './WeekLine.module.css'

export interface WeekHeaderProps {
  model: WeekModel
  onToggle: () => void
}

function headerTip(m: WeekModel): string {
  const h = (hc: number, plus = false) => formatHc(hc, { trimZeros: true, showPlus: plus })
  const { workedHc, targetHc, flexDeltaHc } = m.summary
  return `Worked ${h(workedHc)} h of ${h(targetHc)} h target · flextime ${h(flexDeltaHc, true)} h this week`
}

export function WeekHeader({ model, onToggle }: WeekHeaderProps) {
  const { monday, summary } = model
  const title = weekTitle(monday)
  return (
    <div className={cx(styles.line, styles.open)}>
      <Tooltip content={headerTip(model)} describe={false} placement="bottom-start">
        <button
          type="button"
          className={cx(styles.toggle, styles.headerToggle)}
          aria-expanded
          aria-label={`${title}, collapse`}
          onClick={onToggle}
        >
          <ChevronRight size={16} className={styles.chevron} aria-hidden />
          <span className={styles.title}>{title}</span>
          <span className={styles.range}>
            {weekRangeLabel(monday, model.saturdayHasData, model.sundayHasData)}
          </span>
          <span />
          <span className={styles.share}>
            {summary.sharePct === null ? '' : `${summary.sharePct}% on projects`}
          </span>
        </button>
      </Tooltip>
      <span className={styles.figures}>
        <BookingMark status={summary.booking} showNone={summary.assignedHc > 0} />
      </span>
      <span className={styles.actions}>
        <LikeLastWeekButton model={model} />
        <WeekMenu monday={monday} dates={model.days.map((d) => d.date)} />
      </span>
    </div>
  )
}
