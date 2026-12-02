/**
 * "Result" in the day panel: a small calculation that makes the time rules
 * transparent (lines from logic/dayResult.ts):
 *
 *   Clocked            11 h 10 min
 *   Outside frame         − 13 min
 *   Break                 − 30 min
 *   ✎ Credited by you     + 30 min      time credited by hand (RuleNoteList)
 *   ──────────────────────────
 *   Worked              10.45 h      credited by the rules
 *   Target             − 8.00 h      after 0.50 h absence
 *   ──────────────────────────
 *   Overtime            +2.45 h
 *
 * Clocked time and deductions are durations ("11 h 10 min"), the sums
 * decimal hours. Zero deductions are left out. Worked hours taken from the
 * time system show as a line with "reset" (no field to type them); one from
 * SAP that differs from the rules carries the "SAP" mark and its reason
 * (`TakenLine`). Then the
 * flextime balance change where it differs, the plain sentences on what the
 * rules did, and the project hours with the rest (or the over badge). When
 * the week-level hours of the day's week part cover part of its rest ("the
 * week covers the days", display only), a line "Covered by Whole week" says
 * how much, so the rest here equals the rest row of the week grid.
 */
import { Fragment } from 'react'
import type { DayComputed } from '@shared/rules'
import type { IsoDate, TimeInterval } from '@shared/types'
import { useDayCover, useSapDifference, useSettings } from '@renderer/data'
import { HoursValue, ManualMark } from '@renderer/common'
import { useFormat, useLanguage, useT } from '@renderer/i18n'
import { cx } from '@renderer/ui'
import { calculationLines, hasClockedLine, type CalcLine } from '../logic/dayResult'
import { dayRuleNotes } from '../logic/ruleNotes'
import { OverBadge } from '../week/OverBadge'
import { OvertimeValue } from '../week/OvertimeValue'
import { Minus, ResultLine } from './ResultLine'
import { RuleNoteList } from './RuleNoteList'
import { TakenLine } from './TakenLine'
import styles from './DayResultSection.module.css'
import panel from './DayPanel.module.css'

export interface DayResultSectionProps {
  date: IsoDate
  day: DayComputed
  intervals: readonly TimeInterval[]
}

/** Shared empty list so the prop keeps its identity. */
export const NO_INTERVALS: readonly TimeInterval[] = []

export function DayResultSection({ date, day, intervals }: DayResultSectionProps) {
  const rules = useSettings().timeRules
  const t = useT()
  const lang = useLanguage()
  const fmt = useFormat()
  const notes = dayRuleNotes(lang, day, rules, intervals)
  const calc = calculationLines(day, intervals)
  const minus = t('timesheet.figures.minus')
  const sapDiff = useSapDifference(day)
  const cover = useDayCover(date)

  const calcLine = (line: CalcLine) => {
    switch (line.kind) {
      case 'clocked':
        return <ResultLine label={t('day.result.clocked')}>{fmt.minutes(line.min)}</ResultLine>
      case 'outsideFrame':
      case 'break':
      case 'doctor':
        return (
          <ResultLine label={t(`day.result.${line.kind}`)} tone="deduct">
            <Minus label={minus}>{fmt.minutes(line.min)}</Minus>
          </ResultLine>
        )
      case 'manual':
        return (
          <ResultLine
            label={
              <span className={styles.sapLabel}>
                <ManualMark />
                {t('manualCredit.resultLine')}
              </span>
            }
          >
            <span aria-hidden>{'+ '}</span>
            {fmt.minutes(line.min)}
          </ResultLine>
        )
      case 'trainingDay':
        return (
          <ResultLine label={t('day.result.trainingDay')}>
            <HoursValue hc={day.trainingDayHc} unit dimZero={false} />
          </ResultLine>
        )
      case 'rules':
        return (
          <ResultLine label={sapDiff ? t('sapDiff.rules') : t('day.result.credited')} tone="sum">
            <HoursValue hc={day.ruleWorkedHc} unit dimZero={false} />
          </ResultLine>
        )
      case 'taken':
        return <TakenLine date={date} day={day} from={line.from} sapDiff={sapDiff} />
    }
  }

  return (
    <section className={panel.section}>
      <h4 className={panel.sectionTitle}>{t('day.result.title')}</h4>
      <div className={styles.table}>
        {calc.map((line) => (
          <Fragment key={line.kind}>{calcLine(line)}</Fragment>
        ))}
        <ResultLine
          label={t('timesheet.figures.worked')}
          tone={calc.length > 0 ? 'sum' : 'plain'}
          sub={
            day.manualCreditMin > 0
              ? t('manualCredit.workedSub', { hours: fmt.hours(day.ruleWorkedHc) })
              : hasClockedLine(calc) && !day.isOverridden
                ? t('day.result.creditedSub')
                : undefined
          }
        >
          <HoursValue hc={day.workOnlyHc} unit dimZero={false} />
        </ResultLine>
        <ResultLine
          label={t('timesheet.figures.target')}
          tone={day.effectiveTargetHc > 0 ? 'deduct' : 'plain'}
          sub={
            day.absenceHc > 0
              ? t('day.result.afterAbsence', { hours: fmt.hours(day.absenceHc) })
              : undefined
          }
        >
          {day.effectiveTargetHc > 0 ? (
            <Minus label={minus}>
              <HoursValue hc={day.effectiveTargetHc} unit dimZero={false} />
            </Minus>
          ) : (
            <HoursValue hc={0} unit dimZero={false} />
          )}
        </ResultLine>
        <ResultLine label={t('timesheet.figures.overtime')} tone="sum">
          <OvertimeValue hc={day.overtimeHc} unit trimZeros={false} />
        </ResultLine>
        {day.flexDeltaHc !== day.overtimeHc && (
          <ResultLine label={t('day.result.flextimeChange')}>
            <HoursValue hc={day.flexDeltaHc} showPlus unit dimZero={false} />
          </ResultLine>
        )}
      </div>

      <RuleNoteList date={date} notes={notes} />

      <div className={cx(styles.table, styles.projects)}>
        <ResultLine label={t('day.result.assigned')}>
          <HoursValue hc={day.allocatedHc} unit dimZero={false} />
        </ResultLine>
        {cover.coveredHc > 0 && (
          <ResultLine label={t('day.result.coveredByWeek')}>
            <HoursValue hc={cover.coveredHc} unit dimZero={false} />
          </ResultLine>
        )}
        <ResultLine label={t('timesheet.figures.restStays')}>
          {day.overAllocatedHc > 0 ? (
            <OverBadge hc={day.overAllocatedHc} />
          ) : (
            <HoursValue hc={cover.openHc} unit dimZero={false} />
          )}
        </ResultLine>
      </div>
    </section>
  )
}
