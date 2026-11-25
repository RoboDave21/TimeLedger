/**
 * The period's figures in one row, each labelled once, in the owner's order:
 * Target, Worked, Absence, Overtime (green plus / red minus), On projects
 * (with the share) and the rest on the cost center. Below, a quieter line:
 * working days, home-office days, business-trip days, training days, vacation
 * days, short-time work (those three only when the period has any) and the
 * flextime balance at the end of the period, and - only when there is any - the "Uncredited
 * time" that opens the list of days (the same as in the Timesheet). Target,
 * Absence and Overtime explain themselves in tooltips with the same texts as
 * the Timesheet's month panel.
 */
import type { ReactElement, ReactNode } from 'react'
import type { AbsenceByKind } from '@shared/rules'
import type { Hc } from '@shared/types'
import { goTo } from '@renderer/app/navStore'
import { HoursValue, SapDiffLink, UncreditedLink } from '@renderer/common'
import { useFormat, useT, type MessageKey } from '@renderer/i18n'
import { Tooltip } from '@renderer/ui'
import type { InsightsModel } from '../logic/insightsModel'
import type { InsightsPeriod } from '../logic/period'
import { periodTitle } from './periodTitle'
import styles from './Figures.module.css'

/** A label with an explanation on hover and keyboard focus. */
function TipLabel({ label, tip }: { label: string; tip: ReactElement | string }) {
  return (
    <Tooltip content={tip} describe={false}>
      <span className={styles.tipLabel} tabIndex={0}>
        {label}
      </span>
    </Tooltip>
  )
}

const ABSENCE_KINDS: { kind: keyof AbsenceByKind; key: MessageKey }[] = [
  { kind: 'vacation', key: 'days.vacation' },
  { kind: 'doctor', key: 'days.doctor' },
  { kind: 'flextimeOff', key: 'days.flextime' },
  { kind: 'sick', key: 'days.sick' },
  { kind: 'shortTime', key: 'days.shortTime' },
  { kind: 'other', key: 'days.otherShort' }
]

/** Kinds listed only when the period has any. */
const RARE: readonly (keyof AbsenceByKind)[] = ['shortTime', 'other']

function AbsenceTip({ byKind }: { byKind: AbsenceByKind }) {
  const t = useT()
  return (
    <span className={styles.breakdown}>
      {ABSENCE_KINDS.filter((k) => !RARE.includes(k.kind) || byKind[k.kind] > 0).map((k) => (
        <span key={k.kind} className={styles.breakdownLine}>
          <span>{t(k.key)}</span>
          <HoursValue hc={byKind[k.kind]} trimZeros unit dimZero={false} />
        </span>
      ))}
    </span>
  )
}

/** One count of the quiet line: a label with its explanation, then the number. */
function Count({ label, tip, value }: { label: string; tip: string; value: ReactNode }) {
  return (
    <div>
      <dt>
        <TipLabel label={label} tip={tip} />
      </dt>
      <dd className="num">{value}</dd>
    </div>
  )
}

function Figure({ label, value, sub }: { label: ReactNode; value: ReactNode; sub?: ReactNode }) {
  return (
    <div className={styles.figure}>
      <dt className={styles.label}>{label}</dt>
      <dd className={styles.value}>{value}</dd>
      {sub != null && <dd className={styles.sub}>{sub}</dd>}
    </div>
  )
}

export function Figures({ model, period }: { model: InsightsModel; period: InsightsPeriod }) {
  const t = useT()
  const fmt = useFormat()
  const s = model.total
  const h = (hc: Hc): string => fmt.hours(hc, { trimZeros: true })
  const overtimeTip = t(
    s.absenceHc > 0 ? 'timesheet.figures.overtimeTipAbsences' : 'timesheet.figures.overtimeTip',
    { worked: h(s.workedHc), target: h(s.targetHc), absences: h(s.absenceHc) }
  )
  const value = (hc: Hc) => <HoursValue hc={hc} trimZeros unit dimZero={false} />

  return (
    <section aria-label={t('insights.figures.label')} className={styles.wrap}>
      <dl className={styles.row}>
        <Figure
          label={
            <TipLabel label={t('timesheet.figures.target')} tip={t('timesheet.month.targetTip')} />
          }
          value={value(s.targetHc)}
        />
        <Figure label={t('timesheet.figures.worked')} value={value(s.workedHc)} />
        <Figure
          label={
            <TipLabel
              label={t('timesheet.figures.absence')}
              tip={<AbsenceTip byKind={s.absenceByKind} />}
            />
          }
          value={value(s.absenceHc)}
        />
        <Figure
          label={<TipLabel label={t('timesheet.figures.overtime')} tip={overtimeTip} />}
          value={
            <HoursValue hc={s.overtimeHc} trimZeros unit showPlus toneBySign dimZero={false} />
          }
        />
        <Figure
          label={t('timesheet.figures.onProjects')}
          value={value(s.assignedHc)}
          sub={
            s.sharePct === null
              ? undefined
              : t('insights.figures.shareSub', { share: fmt.percent(s.sharePct) })
          }
        />
        <Figure label={t('timesheet.figures.restCostCenter')} value={value(s.restHc)} />
      </dl>
      <div className={styles.secondaryRow}>
        <dl className={styles.secondary}>
          <Count
            label={t('insights.figures.workingDays')}
            tip={t('insights.figures.workingDaysTip')}
            value={model.workedDays}
          />
          <Count
            label={t('insights.figures.homeOfficeDays')}
            tip={t('insights.figures.homeOfficeDaysTip')}
            value={model.homeOfficeDays}
          />
          {model.businessTripDays > 0 && (
            <Count
              label={t('insights.figures.businessTripDays')}
              tip={t('insights.figures.businessTripDaysTip')}
              value={model.businessTripDays}
            />
          )}
          {model.trainingDays > 0 && (
            <Count
              label={t('insights.figures.trainingDays')}
              tip={t('insights.figures.trainingDaysTip')}
              value={model.trainingDays}
            />
          )}
          <Count
            label={t('insights.figures.vacationDays')}
            tip={t('insights.figures.vacationDaysTip')}
            value={model.vacationDays}
          />
          {model.shortTimeDays > 0 && (
            <Count
              label={t('days.shortTime')}
              tip={t('insights.figures.shortTimeDaysTip')}
              value={
                model.shortTimeDays === 1
                  ? t('insights.figures.shortTimeDaysOne')
                  : t('insights.figures.shortTimeDaysValue', { count: model.shortTimeDays })
              }
            />
          )}
          <div>
            <dt>
              <TipLabel
                label={t('insights.figures.flextimeAt', { date: fmt.dayMonthYear(model.range.to) })}
                tip={t('insights.figures.flextimeTip')}
              />
            </dt>
            <dd>
              <HoursValue
                hc={model.flextimeEndHc}
                trimZeros
                unit
                showPlus
                toneBySign
                dimZero={false}
              />
            </dd>
          </div>
        </dl>
        <UncreditedLink
          layout="inline"
          summary={model.uncredited}
          periodLabel={periodTitle(fmt, period)}
          onOpenDay={(date) => goTo('timesheet', { date, from: 'insights' })}
        />
        <SapDiffLink
          layout="inline"
          summary={model.sapDiffs}
          periodLabel={periodTitle(fmt, period)}
          onOpenDay={(date) => goTo('timesheet', { date, from: 'insights' })}
        />
      </div>
    </section>
  )
}
