/**
 * "Result" in the day panel: a small breakdown that makes the time rules
 * transparent (clocked, frame time, break, credited) with plain sentences
 * about what the rules did ("No break clocked - 30 min deducted
 * automatically"), worked hours taken from the time system (when a day has
 * them: shown with "reset"; there is no field to type them any more), and the
 * owner's figures of the day (a day without clock times shows no stamping lines):
 * Worked (without doctor's visits), Absence, Target (schedule minus
 * absences), Overtime (Worked - Target), plus the flextime balance change
 * where it differs, and the project hours. All hour figures look alike: two
 * decimals and " h" (they are compared down the column); clocked time and the
 * minute deductions are durations ("4:34").
 */
import type { ReactNode } from 'react'
import { Info } from 'lucide-react'
import type { DayComputed } from '@shared/rules'
import type { IsoDate, TimeInterval } from '@shared/types'
import { setWorkedOverride, useSettings } from '@renderer/data'
import { HoursValue } from '@renderer/common'
import { useFormat, useLanguage, useT } from '@renderer/i18n'
import { Button, cx } from '@renderer/ui'
import { dayRuleNotes } from '../logic/ruleNotes'
import { OverBadge } from '../week/OverBadge'
import { OvertimeValue } from '../week/OvertimeValue'
import styles from './DayResultSection.module.css'
import panel from './DayPanel.module.css'

export interface DayResultSectionProps {
  date: IsoDate
  day: DayComputed
  intervals: readonly TimeInterval[]
}

/** Shared empty list so the prop keeps its identity. */
export const NO_INTERVALS: readonly TimeInterval[] = []

function Line({
  label,
  children,
  strong,
  sub
}: {
  label: ReactNode
  children: ReactNode
  strong?: boolean
  sub?: ReactNode
}) {
  return (
    <div className={cx(styles.line, strong && styles.strong)}>
      <span className={styles.label}>
        {label}
        {sub && <span className={styles.sub}>{sub}</span>}
      </span>
      <span className={styles.value}>{children}</span>
    </div>
  )
}

export function DayResultSection({ date, day, intervals }: DayResultSectionProps) {
  const rules = useSettings().timeRules
  const t = useT()
  const lang = useLanguage()
  const fmt = useFormat()
  const minBreak = rules.minBreakByWeekday[day.weekday] ?? 0
  const notes = dayRuleNotes(lang, day, rules, intervals)
  const clocked = day.grossMin + day.frameCutMin
  return (
    <section className={panel.section}>
      <h4 className={panel.sectionTitle}>{t('day.result.title')}</h4>
      {/* A day without clock times (e.g. whole-day vacation) skips the stamping lines;
          so does a day whose times are all vacation / sick (nothing is clocked as work). */}
      {intervals.some((iv) => iv.kind !== 'vacation' && iv.kind !== 'sick') && (
        <div className={styles.table}>
          <Line label={t('day.result.clocked')}>{fmt.duration(clocked)}</Line>
          {day.frameCutMin > 0 && (
            <Line label={t('day.result.outsideFrame')}>-{fmt.duration(day.frameCutMin)}</Line>
          )}
          {minBreak > 0 && (
            <Line label={t('day.result.breakDeducted')}>
              {day.breakDeductMin > 0 ? `-${fmt.duration(day.breakDeductMin)}` : fmt.duration(0)}
            </Line>
          )}
          <Line label={t('day.result.credited')} strong>
            <HoursValue hc={day.ruleWorkedHc} unit dimZero={false} />
          </Line>
        </div>
      )}
      {notes.length > 0 && (
        <ul className={styles.notes}>
          {notes.map((n) => (
            <li key={n.text} className={cx(styles.note, n.tone === 'info' && styles.noteInfo)}>
              {n.tone === 'info' && <Info size={13} aria-hidden className={styles.noteIcon} />}
              {n.text}
            </li>
          ))}
        </ul>
      )}

      {day.isOverridden && (
        <div className={styles.table}>
          <Line label={t('day.result.fromTimeSystem')} strong>
            <span className={styles.override}>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setWorkedOverride(date, undefined)}
                aria-label={t('day.result.resetOverrideLabel', {
                  hours: fmt.hours(day.ruleWorkedHc)
                })}
              >
                {t('day.result.resetOverride')}
              </Button>
              <HoursValue hc={day.workedHc} unit dimZero={false} />
            </span>
          </Line>
        </div>
      )}

      <div className={styles.table}>
        {day.doctorHc > 0 && (
          <Line label={t('day.result.doctor')}>
            -<HoursValue hc={day.doctorHc} unit dimZero={false} />
          </Line>
        )}
        <Line label={t('timesheet.figures.worked')} strong>
          <HoursValue hc={day.workOnlyHc} unit dimZero={false} />
        </Line>
        {day.absenceHc > 0 && (
          <Line label={t('timesheet.figures.absence')}>
            <HoursValue hc={day.absenceHc} unit dimZero={false} />
          </Line>
        )}
        <Line
          label={t('timesheet.figures.target')}
          sub={day.absenceHc > 0 ? t('day.result.afterAbsences') : undefined}
        >
          <HoursValue hc={day.effectiveTargetHc} unit dimZero={false} />
        </Line>
        <Line label={t('timesheet.figures.overtime')}>
          <OvertimeValue hc={day.overtimeHc} unit trimZeros={false} />
        </Line>
        {day.flexDeltaHc !== day.overtimeHc && (
          <Line label={t('day.result.flextimeChange')}>
            <HoursValue hc={day.flexDeltaHc} showPlus unit dimZero={false} />
          </Line>
        )}
        <Line label={t('day.result.assigned')}>
          <HoursValue hc={day.allocatedHc} unit dimZero={false} />
        </Line>
        {day.overAllocatedHc > 0 ? (
          <Line label={t('timesheet.figures.restStays')}>
            <OverBadge hc={day.overAllocatedHc} />
          </Line>
        ) : (
          <Line label={t('timesheet.figures.restStays')}>
            <HoursValue hc={day.unassignedHc} unit dimZero={false} />
          </Line>
        )}
      </div>
    </section>
  )
}
