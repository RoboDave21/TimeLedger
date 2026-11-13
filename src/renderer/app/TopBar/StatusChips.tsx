import { CircleCheck } from 'lucide-react'
import { formatHc } from '@shared/util'
import { HoursValue } from '@renderer/common'
import { goTo } from '../navStore'
import { StatusChip } from './StatusChip'
import { TO_ASSIGN_WINDOW_DAYS, useStatusFigures } from './useStatusFigures'
import styles from './TopBar.module.css'

/** Flextime, Vacation and To assign - always visible on the right of the top bar. */
export function StatusChips() {
  const f = useStatusFigures()
  const days =
    f.vacationDayHc > 0 ? Math.round((f.vacationRemainingHc * 10) / f.vacationDayHc) / 10 : null
  const vacationTip =
    days === null
      ? 'Vacation left this year (taken and planned days subtracted)'
      : `About ${days} days left this year (1 day = ${formatHc(f.vacationDayHc)} h), planned days included`
  const allAssigned = f.toAssignHc === 0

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
      <StatusChip
        label="To assign"
        tone={allAssigned ? 'success' : 'warning'}
        icon={allAssigned ? CircleCheck : undefined}
        value={<HoursValue hc={f.toAssignHc} unit dimZero={false} />}
        tooltip={
          allAssigned
            ? `All hours of the last ${TO_ASSIGN_WINDOW_DAYS} days are assigned to projects`
            : `Hours of the last ${TO_ASSIGN_WINDOW_DAYS} days not yet assigned to a project - click to open the oldest day`
        }
        onClick={allAssigned ? undefined : () => goTo('timesheet', { date: f.oldestUnassigned })}
      />
    </div>
  )
}
