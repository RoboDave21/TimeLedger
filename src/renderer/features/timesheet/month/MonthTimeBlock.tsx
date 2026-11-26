/**
 * Top block of the month panel, the owner's four figures of the calendar
 * month in his order: Target (schedule with absences already deducted),
 * Worked, Absence (tooltip: hours per kind) and Overtime (= Worked - Target,
 * green plus / red minus). Only days with time data count, so the numbers
 * always add up. `extra` goes below them (the quiet "Uncredited time" line).
 */
import type { ReactElement, ReactNode } from 'react'
import type { TimeFigures } from '@shared/stats'
import { HoursValue } from '@renderer/common'
import { useLanguage, useT } from '@renderer/i18n'
import { cx, Tooltip } from '@renderer/ui'
import { absenceLines } from '../logic/dayKinds'
import { overtimeTip } from '../logic/dayTexts'
import { kindClass, kindDotClass } from '../week/kindTone'
import { OvertimeValue } from '../week/OvertimeValue'
import styles from './MonthPanel.module.css'

/** A figure label with a tooltip, reachable by keyboard. */
export function TipLabel({ tip, label }: { tip: ReactElement | string; label: string }) {
  return (
    <Tooltip content={tip} describe={false}>
      <span className={styles.tipLabel} tabIndex={0}>
        {label}
      </span>
    </Tooltip>
  )
}

function AbsenceTip({ time }: { time: TimeFigures }) {
  const lang = useLanguage()
  return (
    <span className={styles.breakdown}>
      {absenceLines(lang, time.absenceByKind).map((l) => (
        <span key={l.kind} className={styles.breakdownLine}>
          <span className={cx(kindDotClass, kindClass(l.kind))} />
          <span>{l.label}</span>
          <HoursValue hc={l.hc} trimZeros unit dimZero={false} className={styles.breakdownHc} />
        </span>
      ))}
    </span>
  )
}

export function MonthTimeBlock({ time, extra }: { time: TimeFigures; extra?: ReactNode }) {
  const t = useT()
  const lang = useLanguage()
  if (time.countedDays === 0) return null
  return (
    <div className={styles.time}>
      <dl className={styles.timeList}>
        <div className={styles.line}>
          <dt>
            <TipLabel label={t('timesheet.figures.target')} tip={t('timesheet.month.targetTip')} />
          </dt>
          <dd>
            <HoursValue hc={time.targetHc} trimZeros unit dimZero={false} />
          </dd>
        </div>
        <div className={styles.line}>
          <dt>{t('timesheet.figures.worked')}</dt>
          <dd>
            <HoursValue hc={time.workedHc} trimZeros unit dimZero={false} />
          </dd>
        </div>
        <div className={styles.line}>
          <dt>
            <TipLabel label={t('timesheet.figures.absence')} tip={<AbsenceTip time={time} />} />
          </dt>
          <dd>
            <HoursValue hc={time.absenceHc} trimZeros unit dimZero={false} />
          </dd>
        </div>
        <div className={styles.line}>
          <dt>{t('timesheet.figures.overtime')}</dt>
          <dd>
            <Tooltip
              content={overtimeTip(lang, time.workedHc, time.absenceHc, time.targetHc)}
              describe={false}
            >
              <span>
                <OvertimeValue hc={time.overtimeHc} unit />
              </span>
            </Tooltip>
          </dd>
        </div>
      </dl>
      {extra}
    </div>
  )
}
