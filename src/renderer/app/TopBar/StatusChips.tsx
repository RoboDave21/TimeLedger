import { formatHc } from '@shared/util'
import { HoursValue } from '@renderer/common'
import { StatusChip } from './StatusChip'
import { useStatusFigures } from './useStatusFigures'
import styles from './TopBar.module.css'

/** Flextime and Vacation - always visible on the right of the top bar. */
export function StatusChips() {
  const f = useStatusFigures()
  const days =
    f.vacationDayHc > 0 ? Math.round((f.vacationRemainingHc * 10) / f.vacationDayHc) / 10 : null
  const vacationTip =
    days === null
      ? 'Vacation left this year (taken and planned days subtracted)'
      : `About ${days} days left this year (1 day = ${formatHc(f.vacationDayHc)} h), planned days included`

  return (
    <div className={styles.chips}>
      <StatusChip
        label="Flextime"
        tone={f.flextimeHc > 0 ? 'success' : f.flextimeHc < 0 ? 'danger' : 'neutral'}
        value={<HoursValue hc={f.flextimeHc} showPlus unit dimZero={false} />}
        tooltip="Flextime balance at the end of today"
      />
      <StatusChip
        label="Vacation"
        tone="info"
        value={<HoursValue hc={f.vacationRemainingHc} unit dimZero={false} />}
        tooltip={vacationTip}
      />
    </div>
  )
}
