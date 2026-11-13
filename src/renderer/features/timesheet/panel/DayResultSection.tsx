/**
 * "Result" in the day panel: a small breakdown that makes the time rules
 * transparent (clocked, frame time, break, credited) with plain sentences
 * about what the rules did ("No break clocked - 30 min deducted
 * automatically"), the manual override, and the owner's figures of the day:
 * Worked (without doctor's visits), Absence, Target (schedule minus
 * absences), Overtime (Worked - Target), plus the flextime balance change
 * where it differs, and the project hours.
 */
import type { ReactNode } from 'react'
import { Info, RotateCcw } from 'lucide-react'
import type { DayComputed } from '@shared/rules'
import type { IsoDate, TimeInterval } from '@shared/types'
import { formatDuration } from '@shared/util'
import { setWorkedOverride, useSettings } from '@renderer/data'
import { HoursValue } from '@renderer/common'
import { cx, HoursInput, IconButton } from '@renderer/ui'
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
  const minBreak = rules.minBreakByWeekday[day.weekday] ?? 0
  const notes = dayRuleNotes(day, rules, intervals)
  const clocked = day.grossMin + day.frameCutMin
  return (
    <section className={panel.section}>
      <h4 className={panel.sectionTitle}>Result</h4>
      <div className={styles.table}>
        <Line label="Clocked time">{formatDuration(clocked)}</Line>
        {day.frameCutMin > 0 && (
          <Line label="Outside frame time">-{formatDuration(day.frameCutMin)}</Line>
        )}
        {minBreak > 0 && (
          <Line label="Break deducted">
            {day.breakDeductMin > 0 ? `-${formatDuration(day.breakDeductMin)}` : '0:00'}
          </Line>
        )}
        <Line label="Credited by the rules" strong>
          <HoursValue hc={day.ruleWorkedHc} unit dimZero={false} />
        </Line>
      </div>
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

      <div className={styles.override}>
        <label className={styles.overrideLabel} htmlFor={`override-${date}`}>
          The time system credited something else? Enter it here
        </label>
        <div className={styles.overrideField}>
          <HoursInput
            id={`override-${date}`}
            size="sm"
            value={day.isOverridden ? day.workedHc : null}
            placeholder="-"
            onCommit={(hc) => setWorkedOverride(date, hc ?? undefined)}
            className={styles.overrideInput}
          />
          {day.isOverridden && (
            <IconButton
              icon={RotateCcw}
              size="sm"
              label="Back to the rule result"
              onClick={() => setWorkedOverride(date, undefined)}
            />
          )}
        </div>
      </div>

      <div className={styles.table}>
        {day.doctorHc > 0 && (
          <Line label="Doctor's visit (not worked time)">
            -<HoursValue hc={day.doctorHc} />
          </Line>
        )}
        <Line label="Worked" strong>
          <HoursValue hc={day.workOnlyHc} unit dimZero={false} />
        </Line>
        {day.absenceHc > 0 && (
          <Line label="Absence">
            <HoursValue hc={day.absenceHc} />
          </Line>
        )}
        <Line label="Target" sub={day.absenceHc > 0 ? ' (after absences)' : undefined}>
          <HoursValue hc={day.effectiveTargetHc} dimZero={false} />
        </Line>
        <Line label="Overtime">
          <OvertimeValue hc={day.overtimeHc} />
        </Line>
        {day.flexDeltaHc !== day.overtimeHc && (
          <Line label="Flextime balance change">
            <HoursValue hc={day.flexDeltaHc} showPlus />
          </Line>
        )}
        <Line label="Assigned to projects">
          <HoursValue hc={day.allocatedHc} />
        </Line>
        {day.overAllocatedHc > 0 ? (
          <Line label="Rest, stays on cost center">
            <OverBadge hc={day.overAllocatedHc} />
          </Line>
        ) : (
          <Line label="Rest, stays on cost center">
            <HoursValue hc={day.unassignedHc} />
          </Line>
        )}
      </div>
    </section>
  )
}
