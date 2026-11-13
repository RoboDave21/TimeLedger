/**
 * Top block of the month panel: Worked, Absences (when there are any),
 * Target and Overtime of the calendar month - the owner's figures: Target is
 * the schedule with absences already deducted, Overtime = Worked - Target.
 * Only days with time data count (also for the target), so the numbers
 * always add up. Overtime is quiet; its tooltip explains the sum.
 */
import type { TimeFigures } from '@shared/stats'
import { HoursValue } from '@renderer/common'
import { Tooltip } from '@renderer/ui'
import { overtimeTip } from '../logic/dayTexts'
import { OvertimeValue } from '../week/OvertimeValue'
import styles from './MonthPanel.module.css'

export function MonthTimeBlock({ time }: { time: TimeFigures }) {
  if (time.countedDays === 0) return null
  return (
    <dl className={styles.time}>
      <div className={styles.line}>
        <dt>Worked</dt>
        <dd>
          <HoursValue hc={time.workedHc} trimZeros unit dimZero={false} />
        </dd>
      </div>
      {time.absenceHc > 0 && (
        <div className={styles.line}>
          <dt>Absences</dt>
          <dd>
            <HoursValue hc={time.absenceHc} trimZeros unit dimZero={false} />
          </dd>
        </div>
      )}
      <div className={styles.line}>
        <dt title="Scheduled time of the days with times or an absence, minus the absences">
          Target
        </dt>
        <dd>
          <HoursValue hc={time.targetHc} trimZeros unit dimZero={false} />
        </dd>
      </div>
      <div className={styles.line}>
        <dt>Overtime</dt>
        <dd>
          <Tooltip
            content={overtimeTip(time.workedHc, time.absenceHc, time.targetHc)}
            describe={false}
          >
            <span>
              <OvertimeValue hc={time.overtimeHc} unit />
            </span>
          </Tooltip>
        </dd>
      </div>
    </dl>
  )
}
