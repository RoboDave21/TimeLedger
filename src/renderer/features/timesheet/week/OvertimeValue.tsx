/**
 * Overtime of a day, week or month (credited hours + absence credit - target,
 * the flextime delta) in a quiet secondary style: muted digits, only the sign
 * carries a subtle tone (green plus, red minus). Never an alarm.
 */
import type { Hc } from '@shared/types'
import { HoursValue } from '@renderer/common'
import { cx } from '@renderer/ui'
import styles from './OvertimeValue.module.css'

export interface OvertimeValueProps {
  hc: Hc
  /** Append " h". */
  unit?: boolean
  className?: string
}

export function OvertimeValue({ hc, unit, className }: OvertimeValueProps) {
  const sign = hc > 0 ? '+' : hc < 0 ? '−' : ''
  return (
    <span className={cx(styles.value, className)}>
      {sign && (
        <span className={hc > 0 ? styles.plus : styles.minus} aria-hidden>
          {sign}
        </span>
      )}
      {sign && <span className="sr-only">{hc > 0 ? 'plus ' : 'minus '}</span>}
      <HoursValue
        hc={Math.abs(hc)}
        trimZeros
        unit={unit}
        dimZero={false}
        className={styles.digits}
      />
    </span>
  )
}
