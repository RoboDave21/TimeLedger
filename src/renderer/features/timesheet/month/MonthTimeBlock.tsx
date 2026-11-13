/**
 * Top block of the month panel, the owner's four figures of the calendar
 * month in his order: Target (schedule with absences already deducted),
 * Worked, Absence (tooltip: hours per kind) and Overtime (= Worked - Target,
 * green plus / red minus). Only days with time data count, so the numbers
 * always add up.
 */
import type { ReactElement } from 'react'
import type { TimeFigures } from '@shared/stats'
import { HoursValue } from '@renderer/common'
import { cx, Tooltip } from '@renderer/ui'
import { absenceLines, DAY_KIND_TONES } from '../logic/dayKinds'
import { overtimeTip } from '../logic/dayTexts'
import { OvertimeValue } from '../week/OvertimeValue'
import styles from './MonthPanel.module.css'

export const TARGET_TIP =
  'Scheduled hours. Vacation, flextime off, sick leave, doctor’s visits and public holidays are already deducted.'

/** A figure label with a tooltip, reachable by keyboard. */
function TipLabel({ tip, label }: { tip: ReactElement | string; label: string }) {
  return (
    <Tooltip content={tip} describe={false}>
      <span className={styles.tipLabel} tabIndex={0}>
        {label}
      </span>
    </Tooltip>
  )
}

function AbsenceTip({ time }: { time: TimeFigures }) {
  return (
    <span className={styles.breakdown}>
      {absenceLines(time.absenceByKind).map((l) => (
        <span key={l.kind} className={styles.breakdownLine}>
          <span className={cx(styles.kindDot, styles[`kind-${DAY_KIND_TONES[l.kind]}`])} />
          <span>{l.label}</span>
          <HoursValue hc={l.hc} trimZeros unit dimZero={false} className={styles.breakdownHc} />
        </span>
      ))}
    </span>
  )
}

export function MonthTimeBlock({ time }: { time: TimeFigures }) {
  if (time.countedDays === 0) return null
  return (
    <dl className={styles.time}>
      <div className={styles.line}>
        <dt>
          <TipLabel label="Target" tip={TARGET_TIP} />
        </dt>
        <dd>
          <HoursValue hc={time.targetHc} trimZeros unit dimZero={false} />
        </dd>
      </div>
      <div className={styles.line}>
        <dt>Worked</dt>
        <dd>
          <HoursValue hc={time.workedHc} trimZeros unit dimZero={false} />
        </dd>
      </div>
      <div className={styles.line}>
        <dt>
          <TipLabel label="Absence" tip={<AbsenceTip time={time} />} />
        </dt>
        <dd>
          <HoursValue hc={time.absenceHc} trimZeros unit dimZero={false} />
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
