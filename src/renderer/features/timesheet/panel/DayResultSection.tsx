/**
 * "Result" in the day panel: a small breakdown that makes the time rules
 * transparent (clocked, frame time, break, credited), the manual override,
 * and what the day means for flextime and for the project hours.
 */
import type { ReactNode } from 'react'
import { RotateCcw } from 'lucide-react'
import type { DayComputed } from '@shared/rules'
import type { IsoDate } from '@shared/types'
import { formatDuration } from '@shared/util'
import { setWorkedOverride, useSettings } from '@renderer/data'
import { HoursValue } from '@renderer/common'
import { cx, HoursInput, IconButton } from '@renderer/ui'
import styles from './DayResultSection.module.css'
import panel from './DayPanel.module.css'

export interface DayResultSectionProps {
  date: IsoDate
  day: DayComputed
}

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

export function DayResultSection({ date, day }: DayResultSectionProps) {
  const minBreak = useSettings().timeRules.minBreakByWeekday[day.weekday] ?? 0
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
          <Line
            label="Break deducted"
            sub={`taken ${Math.min(day.breakTakenMin, minBreak)} of ${minBreak} min`}
          >
            {day.breakDeductMin > 0 ? `-${formatDuration(day.breakDeductMin)}` : '0:00'}
          </Line>
        )}
        <Line label="Credited by the rules" strong>
          <HoursValue hc={day.ruleWorkedHc} unit dimZero={false} />
        </Line>
      </div>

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
        <Line label="Worked" strong>
          <HoursValue hc={day.workedHc} unit dimZero={false} />
        </Line>
        {day.absenceCreditHc > 0 && (
          <Line label="Covered by absence">
            +<HoursValue hc={day.absenceCreditHc} />
          </Line>
        )}
        <Line label="Target">
          <HoursValue hc={day.targetHc} dimZero={false} />
        </Line>
        <Line label="Effect on flextime">
          <HoursValue hc={day.flexDeltaHc} showPlus toneBySign />
        </Line>
        <Line label="Assigned to projects">
          <HoursValue hc={day.allocatedHc} />
        </Line>
        {day.overAllocatedHc > 0 ? (
          <Line label="Over-allocated">
            <HoursValue hc={day.overAllocatedHc} tone="danger" />
          </Line>
        ) : (
          <Line label="Still to assign">
            <HoursValue hc={day.unassignedHc} tone={day.unassignedHc > 0 ? 'warning' : undefined} />
          </Line>
        )}
      </div>
    </section>
  )
}
