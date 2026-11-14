/**
 * The figures of the period in one quiet row, each labelled: Worked, On
 * projects (with its share of Worked, "93 %"), Rest (stays on the cost
 * center, neutral) and, only when something in the period is booked already,
 * Already booked and - the one prominent number - To book now (the total of
 * the table; "In the table" while booked hours are shown too). With nothing
 * booked On projects is the prominent number.
 */
import type { ReactNode } from 'react'
import { sharePct } from '@shared/stats'
import type { Hc } from '@shared/types'
import { HoursValue } from '@renderer/common'
import { useFormat, useT } from '@renderer/i18n'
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
  const fmt = useFormat()
  const onlyUnbooked = useBookingUi((s) => s.onlyUnbooked)
  const { table } = model
  // Nothing booked yet: On projects, Already booked and To book now would be
  // the same number, so On projects alone is shown, as the prominent one.
  const anyBooked = model.unbookedSwitchMatters
  const showsBooked = !onlyUnbooked && anyBooked
  const share = sharePct(table.allocatedHc, table.workedHc)
  return (
    <dl
      className={cx(styles.figures, !anyBooked && styles.figuresShort)}
      aria-label={t('booking.figures.label')}
    >
      <Figure label={t('booking.figures.worked')} hc={table.workedHc} />
      <Figure
        main={!anyBooked}
        label={t('booking.figures.onProjects')}
        hc={table.allocatedHc}
        sub={share === null ? undefined : fmt.percent(share)}
      />
      <Figure label={t('booking.figures.rest')} hc={table.unassignedHc} />
      {anyBooked && (
        <>
          <Figure label={t('booking.figures.alreadyBooked')} hc={table.alreadyBookedHc} />
          <Figure
            main
            label={showsBooked ? t('booking.figures.inTable') : t('booking.figures.toBookNow')}
            hc={table.totalHc}
            sub={showsBooked ? t('booking.figures.inTableSub') : undefined}
          />
        </>
      )}
    </dl>
  )
}
