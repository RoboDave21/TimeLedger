/**
 * Header of a week card: "Week 46", the date range, "This week", and the
 * week's figures (worked / target, flextime change and balance, assignment
 * status, SAP booking state) plus the week menu.
 */
import type { DayBookingStatus } from '@shared/booking'
import type { Hc, IsoDate } from '@shared/types'
import { HoursValue } from '@renderer/common'
import { Badge, Tooltip } from '@renderer/ui'
import { weekRangeLabel, weekTitle } from '../logic/weekLabel'
import type { WeekSummary } from '../logic/weekSummary'
import { WeekMenu } from './WeekMenu'
import styles from './WeekHeader.module.css'

export interface WeekHeaderProps {
  monday: IsoDate
  summary: WeekSummary
  isCurrent: boolean
  /** Flextime balance at the end of the week (undefined while not known). */
  flexEndHc?: Hc
  booking: DayBookingStatus
  /** Project ids of last week (for "Add last week's projects"). */
  lastWeekIds: string[]
  /** Dates of the week (Monday..Sunday) for "Clear all allocations". */
  dates: IsoDate[]
}

const BOOKING_BADGES: Record<
  Exclude<DayBookingStatus, 'none'>,
  [string, 'success' | 'neutral' | 'warning']
> = {
  booked: ['Booked', 'success'],
  partial: ['Partly booked', 'neutral'],
  changed: ['Changed after booking', 'warning']
}

function Status({ summary }: { summary: WeekSummary }) {
  if (summary.unassignedHc > 0) {
    return (
      <Badge tone="warning">
        <HoursValue hc={summary.unassignedHc} tone="warning" /> h to assign
      </Badge>
    )
  }
  if (summary.overAllocatedHc > 0) {
    return (
      <Badge tone="danger">
        <HoursValue hc={summary.overAllocatedHc} tone="danger" /> h over
      </Badge>
    )
  }
  if (summary.workedHc > 0) return <Badge tone="success">All assigned</Badge>
  return null
}

export function WeekHeader(p: WeekHeaderProps) {
  const { summary } = p
  const booking = p.booking === 'none' ? null : BOOKING_BADGES[p.booking]
  return (
    <header className={styles.header}>
      <div className={styles.titles}>
        <h3 className={styles.title}>{weekTitle(p.monday)}</h3>
        <span className={styles.range}>{weekRangeLabel(p.monday)}</span>
        {p.isCurrent && <Badge tone="accent">This week</Badge>}
      </div>
      <div className={styles.figures}>
        <Tooltip content="Worked / target hours of the week">
          <span className={styles.figure}>
            <HoursValue hc={summary.workedHc} dimZero={false} />
            <span className={styles.sep}>/</span>
            <HoursValue hc={summary.targetHc} dimZero={false} unit />
          </span>
        </Tooltip>
        <Tooltip content="Flextime change of the week">
          <span className={styles.figure}>
            <span className={styles.caption}>Flextime</span>
            <HoursValue hc={summary.flexDeltaHc} showPlus toneBySign />
          </span>
        </Tooltip>
        {p.flexEndHc !== undefined && (
          <Tooltip content="Flextime balance at the end of the week">
            <span className={styles.figure}>
              <span className={styles.caption}>Balance</span>
              <HoursValue hc={p.flexEndHc} showPlus dimZero={false} />
            </span>
          </Tooltip>
        )}
        <Status summary={summary} />
        {booking && <Badge tone={booking[1]}>{booking[0]}</Badge>}
        <WeekMenu monday={p.monday} dates={p.dates} lastWeekIds={p.lastWeekIds} />
      </div>
    </header>
  )
}
