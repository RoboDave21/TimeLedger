/**
 * Top block of the month panel: Worked, Target and Overtime of the calendar
 * month (plus Absences when vacation / sick / paid leave filled the target). Only days with time data count (also for the target), so the three
 * numbers always add up. Overtime is quiet; its tooltip explains the sum.
 */
import { HoursValue } from '@renderer/common'
import { Tooltip } from '@renderer/ui'
import { overtimeTip } from '../logic/dayTexts'
import type { MonthTime } from '../logic/monthTime'
import { OvertimeValue } from '../week/OvertimeValue'
import styles from './MonthPanel.module.css'

export function MonthTimeBlock({ time }: { time: MonthTime }) {
  if (time.empty) return null
  return (
    <dl className={styles.time}>
      <div className={styles.line}>
        <dt>Worked</dt>
        <dd>
          <HoursValue hc={time.workedHc} trimZeros unit dimZero={false} />
        </dd>
      </div>
      {time.absenceCreditHc > 0 && (
        <div className={styles.line}>
          <dt>Absences</dt>
          <dd>
            <HoursValue hc={time.absenceCreditHc} trimZeros unit dimZero={false} />
          </dd>
        </div>
      )}
      <div className={styles.line}>
        <dt title="Target of the days with times or an absence">Target</dt>
        <dd>
          <HoursValue hc={time.targetHc} trimZeros unit dimZero={false} />
        </dd>
      </div>
      <div className={styles.line}>
        <dt>Overtime</dt>
        <dd>
          <Tooltip
            content={overtimeTip(time.workedHc, time.absenceCreditHc, time.targetHc)}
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
