/**
 * "October by project": what the calendar month adds up to. Target, Worked,
 * Absence and Overtime on top, then what will be booked in SAP: projects with
 * their hours, on projects vs rest (stays on the own cost center), the filled
 * over-assignment badge when more is on projects than worked, the share on
 * projects (neutral, no goal) and how much is booked. Below the four
 * figures, only when there is any, the quiet "Uncredited time" line that
 * opens the list of days, right below it "Credited differently by SAP" (days
 * that keep SAP's value), and the month's flextime payout with its "not paid
 * out this month" switch (only when a payout applies).
 * Can be collapsed (remembered in localStorage).
 */
import { useState } from 'react'
import { PanelRightClose, PanelRightOpen } from 'lucide-react'
import { parseIsoDate } from '@shared/calendar'
import type { IsoDate } from '@shared/types'
import {
  HoursValue,
  ManualCreditLink,
  PROJECT_OTHER_COLOR,
  SapDiffLink,
  UncreditedLink
} from '@renderer/common'
import { useProjectsById } from '@renderer/data'
import { useFormat, useT } from '@renderer/i18n'
import { IconButton, SplitBar } from '@renderer/ui'
import { goTo } from '@renderer/app/navStore'
import { openDayPanel } from '../state/timesheetUi'
import { OverBadge } from '../week/OverBadge'
import type { MonthModel } from './useMonthModel'
import { MonthBookingFooter } from './MonthBookingFooter'
import { MonthPayoutLine } from './MonthPayoutLine'
import { MonthProjectList } from './MonthProjectList'
import { MonthTimeBlock } from './MonthTimeBlock'
import styles from './MonthPanel.module.css'

const STORAGE_KEY = 'timeledger.timesheet.monthPanelCollapsed'

function readCollapsed(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

export interface MonthPanelProps {
  model: MonthModel
}

export function MonthPanel({ model }: MonthPanelProps) {
  const [collapsed, setCollapsed] = useState(readCollapsed)
  const projectsById = useProjectsById()
  const { summary, from, to } = model
  const t = useT()
  const fmt = useFormat()
  const { year, month } = parseIsoDate(from)
  const monthLabel = fmt.monthName(month)
  const byProject = t('timesheet.month.byProject', { month: monthLabel })

  // A day of the uncredited-time list: highlight it in its week and open its panel.
  const openDay = (date: IsoDate): void => {
    goTo('timesheet', { date })
    openDayPanel(date)
  }

  const toggle = (): void => {
    setCollapsed(!collapsed)
    try {
      localStorage.setItem(STORAGE_KEY, collapsed ? '0' : '1')
    } catch {
      // Not important enough to report.
    }
  }

  if (collapsed) {
    return (
      <aside className={styles.collapsed} aria-label={byProject}>
        <IconButton
          icon={PanelRightOpen}
          size="sm"
          label={t('timesheet.month.showPanel', { month: monthLabel })}
          onClick={toggle}
        />
        {summary.sharePct !== null && (
          <span className={styles.collapsedShare} title={t('timesheet.figures.shareOnProjects')}>
            {fmt.percent(summary.sharePct)}
          </span>
        )}
      </aside>
    )
  }

  const share = summary.sharePct
  return (
    <aside className={styles.panel} aria-label={byProject}>
      <header className={styles.header}>
        <div>
          <h3 className={styles.title}>{byProject}</h3>
          <p className={styles.subtitle}>
            {t('timesheet.month.subtitle', { range: fmt.dateRange(from, to, { year: false }) })}
          </p>
        </div>
        <IconButton
          icon={PanelRightClose}
          size="sm"
          label={t('timesheet.month.hidePanel')}
          onClick={toggle}
        />
      </header>

      <MonthTimeBlock
        time={summary}
        extra={
          <>
            <UncreditedLink
              summary={model.uncredited}
              periodLabel={fmt.monthYear(year, month)}
              onOpenDay={openDay}
            />
            <SapDiffLink
              summary={model.sapDiffs}
              periodLabel={fmt.monthYear(year, month)}
              onOpenDay={openDay}
            />
            <ManualCreditLink
              summary={model.manualCredits}
              periodLabel={fmt.monthYear(year, month)}
              onOpenDay={openDay}
            />
            <MonthPayoutLine month={`${year}-${String(month).padStart(2, '0')}`} />
          </>
        }
      />

      <MonthProjectList summary={summary} colors={model.colors} projectsById={projectsById} />

      <dl className={styles.totals}>
        <div className={styles.line}>
          <dt>{t('timesheet.figures.onProjects')}</dt>
          <dd>
            <HoursValue hc={summary.assignedHc} trimZeros unit dimZero={false} />
          </dd>
        </div>
        <div className={styles.line}>
          <dt>{t('timesheet.figures.restCostCenter')}</dt>
          <dd>
            <HoursValue hc={summary.restHc} trimZeros unit dimZero={false} />
          </dd>
        </div>
        {summary.overAssignedHc > 0 && (
          <div className={styles.line}>
            <dt>{t('timesheet.month.assignedTooMuch')}</dt>
            <dd>
              <OverBadge hc={summary.overAssignedHc} />
            </dd>
          </div>
        )}
        <div className={styles.line}>
          <dt>{t('timesheet.figures.shareOnProjects')}</dt>
          <dd className={styles.share}>{share === null ? '–' : fmt.percent(share)}</dd>
        </div>
      </dl>
      <SplitBar
        size="md"
        total={100}
        segments={[{ key: 'share', value: share ?? 0, color: PROJECT_OTHER_COLOR }]}
        label={t('timesheet.month.shareLabel', { share: fmt.percent(share ?? 0) })}
      />

      <MonthBookingFooter
        summary={summary}
        changedWeeks={model.changedWeeks}
        from={from}
        monthLabel={monthLabel}
      />
    </aside>
  )
}
