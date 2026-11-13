/**
 * The figures of the period in one quiet row, each labelled: Worked, On
 * projects, Rest (stays on the cost center, neutral), Already booked and -
 * the one prominent number - To book now (the total of the table; "In the
 * table" while booked hours are shown too).
 */
import type { ReactNode } from 'react'
import type { Hc } from '@shared/types'
import { HoursValue } from '@renderer/common'
import { useT } from '@renderer/i18n'
import { cx } from '@renderer/ui'
import type { BookingModel } from '../logic/bookingModel'
import { useBookingUi } from '../state/bookingUi'
import styles from './parts.module.css'

function Figure({
  label,
  hc,
  sub,
  main
}: {
  label: string
  hc: Hc
  sub?: ReactNode
  main?: boolean
}) {
  return (
    <div className={cx(styles.figure, main && styles.mainFigure)}>
      <dt className={styles.figureLabel}>{label}</dt>
      <dd className={styles.figureValue}>
        <HoursValue hc={hc} trimZeros unit dimZero={false} />
        {sub && <span className={styles.figureSub}>{sub}</span>}
      </dd>
    </div>
  )
}

export function BookingFigures({ model }: { model: BookingModel }) {
  const t = useT()
  const onlyUnbooked = useBookingUi((s) => s.onlyUnbooked)
  const { table } = model
  const showsBooked = !onlyUnbooked && model.unbookedSwitchMatters
  return (
    <dl className={styles.figures} aria-label={t('booking.figures.label')}>
      <Figure label={t('booking.figures.worked')} hc={table.workedHc} />
      <Figure label={t('booking.figures.onProjects')} hc={table.allocatedHc} />
      <Figure label={t('booking.figures.rest')} hc={table.unassignedHc} />
      <Figure label={t('booking.figures.alreadyBooked')} hc={table.alreadyBookedHc} />
      <Figure
        main
        label={showsBooked ? t('booking.figures.inTable') : t('booking.figures.toBookNow')}
        hc={table.totalHc}
        sub={showsBooked ? t('booking.figures.inTableSub') : undefined}
      />
    </dl>
  )
}
