/**
 * "Stored now" of one pasted day: the clock times, and on a conflict day the
 * whole-day absence ("Vacation, whole day") or the worked value taken over
 * ("8.50 h taken over") that writing the day replaces. What is replaced is
 * struck through while the day is ticked.
 */
import type { AbsenceType } from '@shared/types'
import { useFormat, useT, type MessageKey } from '@renderer/i18n'
import { cx } from '@renderer/ui'
import type { GfosRowView } from '../logic/gfosModel'
import { IntervalList } from './IntervalList'
import styles from './Gfos.module.css'

/** Name of a whole-day absence, like the day kinds everywhere ("days.<kind>"). */
export const ABSENCE_NAME: Record<AbsenceType, MessageKey> = {
  vacation: 'days.vacation',
  sick: 'days.sick',
  flextime: 'days.flextime',
  otherPaid: 'days.other',
  shortTime: 'days.shortTime',
  training: 'days.training'
}

export function StoredCell({ row }: { row: GfosRowView }) {
  const t = useT()
  const fmt = useFormat()
  const replaces = row.status === 'conflict' ? row.replaces : undefined
  const struck = row.status === 'changed' || (row.status === 'conflict' && row.selected)
  if (!replaces) return <IntervalList intervals={row.before} struck={struck} />
  return (
    <span className={styles.stored}>
      {row.before.length > 0 && <IntervalList intervals={row.before} struck={struck} />}
      {replaces.absence !== undefined && (
        <span className={cx(styles.storedValue, struck && styles.struckText)}>
          {t('importer.gfos.storedAbsence', { kind: t(ABSENCE_NAME[replaces.absence]) })}
        </span>
      )}
      {replaces.workedOverrideHc !== undefined && (
        <span className={cx('num', styles.storedValue, struck && styles.struckText)}>
          {t('importer.gfos.storedOverride', {
            hours: fmt.hours(replaces.workedOverrideHc, { unit: true })
          })}
        </span>
      )}
    </span>
  )
}
