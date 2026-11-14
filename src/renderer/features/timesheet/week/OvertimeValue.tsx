/**
 * Overtime of a day, week or month (Worked - Target, a signed change):
 * positive values in the success (green) text colour, negative ones in the
 * danger (red) text colour, normal weight; zero stays neutral. A delta, never
 * an alarm - over-assignment has its own, much stronger badge (OverBadge).
 */
import type { Hc } from '@shared/types'
import { HoursValue } from '@renderer/common'
import { useT } from '@renderer/i18n'
import { cx } from '@renderer/ui'
import styles from './OvertimeValue.module.css'

export interface OvertimeValueProps {
  hc: Hc
  /** Append " h". */
  unit?: boolean
  /** Drop needless zeros ("+0.7", default); false keeps two decimals (day panel table). */
  trimZeros?: boolean
  className?: string
}

export function OvertimeValue({ hc, unit, trimZeros = true, className }: OvertimeValueProps) {
  const t = useT()
  const sign = hc > 0 ? '+' : hc < 0 ? '−' : ''
  return (
    <span className={cx(styles.value, hc > 0 && styles.plus, hc < 0 && styles.minus, className)}>
      {sign && <span aria-hidden>{sign}</span>}
      {sign && (
        <span className="sr-only">
          {hc > 0 ? t('timesheet.figures.plus') : t('timesheet.figures.minus')}{' '}
        </span>
      )}
      <HoursValue
        hc={Math.abs(hc)}
        trimZeros={trimZeros}
        unit={unit}
        dimZero={false}
        className={styles.digits}
      />
    </span>
  )
}
