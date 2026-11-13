import { HoursValue } from '@renderer/common'
import { useFormat, useT } from '@renderer/i18n'
import { StatusChip } from './StatusChip'
import { useStatusFigures } from './useStatusFigures'
import styles from './TopBar.module.css'

/** Flextime and Vacation - always visible on the right of the top bar. */
export function StatusChips() {
  const f = useStatusFigures()
  const t = useT()
  const fmt = useFormat()
  // Days with one decimal, from integer maths (Hc / Hc).
  const days =
    f.vacationDayHc > 0 ? Math.round((f.vacationRemainingHc * 10) / f.vacationDayHc) : null
  const vacationTip =
    days === null
      ? t('shell.vacationTip')
      : t('shell.vacationDaysTip', {
          days: fmt.hours(days * 10, { decimals: 1, trimZeros: true }),
          dayHours: fmt.hours(f.vacationDayHc)
        })

  return (
    <div className={styles.chips}>
      <StatusChip
        label={t('shell.flextime')}
        tone={f.flextimeHc > 0 ? 'success' : f.flextimeHc < 0 ? 'danger' : 'neutral'}
        value={<HoursValue hc={f.flextimeHc} showPlus unit dimZero={false} />}
        tooltip={t('shell.flextimeTip')}
      />
      <StatusChip
        label={t('shell.vacation')}
        tone="info"
        value={<HoursValue hc={f.vacationRemainingHc} unit dimZero={false} />}
        tooltip={vacationTip}
      />
    </div>
  )
}
