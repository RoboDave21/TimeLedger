/**
 * Clock intervals of a day in one line: "07:38-16:50 · 17:15-19:13 Home office".
 * An interval without an end is shown as open; a broken one (end before start)
 * in the warning (amber) colour, like broken clock times everywhere.
 */
import type { IntervalKind, TimeInterval } from '@shared/types'
import { useFormat, useT, type MessageKey } from '@renderer/i18n'
import { Tooltip, cx } from '@renderer/ui'
import styles from './Gfos.module.css'

const KIND_LABEL: Record<IntervalKind, MessageKey | null> = {
  office: null,
  homeoffice: 'days.homeoffice',
  businessTrip: 'days.businessTrip',
  // Shown as a business trip, like everywhere the owner's day kinds appear.
  passiveTravel: 'days.businessTrip',
  training: 'days.training',
  paidAbsence: 'days.doctor',
  flextime: 'days.flextime',
  vacation: 'days.vacation',
  sick: 'days.sick'
}

export function IntervalList({
  intervals,
  struck
}: {
  intervals: TimeInterval[]
  struck?: boolean
}) {
  const t = useT()
  const fmt = useFormat()
  if (intervals.length === 0) return <span className={styles.none}>{t('importer.gfos.none')}</span>
  return (
    <span className={cx(styles.intervals, struck && styles.struck)}>
      {intervals.map((iv, i) => {
        const label = KIND_LABEL[iv.kind]
        const broken = iv.end !== null && iv.end < iv.start
        return (
          <span key={i} className={styles.interval}>
            <span className={cx('num', broken && styles.broken)}>
              {fmt.clock(iv.start)}-{iv.end === null ? '' : fmt.clock(iv.end)}
            </span>
            {iv.end === null && (
              <Tooltip content={t('importer.gfos.openTip')}>
                <span tabIndex={0} className={styles.open}>
                  {t('importer.gfos.open')}
                </span>
              </Tooltip>
            )}
            {label && <span className={styles.kind}>{t(label)}</span>}
          </span>
        )
      })}
    </span>
  )
}
