/**
 * "October by project": what the calendar month adds up to, i.e. what will be
 * booked in SAP. Projects with their hours, on projects vs rest (stays on the
 * own cost center), the share on projects against the goal, and how much is
 * booked. Neutral colours only - a share below the goal is not a warning.
 * Can be collapsed (remembered in localStorage).
 */
import { useState } from 'react'
import { PanelRightClose, PanelRightOpen } from 'lucide-react'
import { monthName, parseIsoDate } from '@shared/calendar'
import { goTo } from '@renderer/app/navStore'
import { HoursValue, PROJECT_OTHER_COLOR } from '@renderer/common'
import { useProjectsById, useSettings } from '@renderer/data'
import { Button, IconButton, SplitBar } from '@renderer/ui'
import { rangeLabel } from '../logic/weekLabel'
import type { MonthModel } from './useMonthModel'
import { MonthProjectList } from './MonthProjectList'
import styles from './MonthPanel.module.css'

const STORAGE_KEY = 'timeledger.timesheet.monthPanelCollapsed'
const DEFAULT_GOAL_PCT = 90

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
  const settings = useSettings()
  const projectsById = useProjectsById()
  // Older stored settings (browser preview) may lack the goal; fall back to the default.
  const goalPct = settings.projectShareGoalPct ?? DEFAULT_GOAL_PCT
  const { summary, from, to } = model
  const monthLabel = monthName(parseIsoDate(from).month, 'en')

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
      <aside className={styles.collapsed} aria-label={`${monthLabel} by project`}>
        <IconButton
          icon={PanelRightOpen}
          size="sm"
          label={`Show ${monthLabel} by project`}
          onClick={toggle}
        />
        {summary.sharePct !== null && (
          <span className={styles.collapsedShare} title="Share on projects">
            {summary.sharePct}%
          </span>
        )}
      </aside>
    )
  }

  const share = summary.sharePct
  return (
    <aside className={styles.panel} aria-label={`${monthLabel} by project`}>
      <header className={styles.header}>
        <div>
          <h3 className={styles.title}>{monthLabel} by project</h3>
          <p className={styles.subtitle}>{rangeLabel(from, to)}, as booked in SAP</p>
        </div>
        <IconButton icon={PanelRightClose} size="sm" label="Hide this panel" onClick={toggle} />
      </header>

      <MonthProjectList summary={summary} colors={model.colors} projectsById={projectsById} />

      <dl className={styles.totals}>
        <div className={styles.line}>
          <dt>On projects</dt>
          <dd>
            <HoursValue hc={summary.assignedHc} trimZeros unit dimZero={false} />
          </dd>
        </div>
        <div className={styles.line}>
          <dt>Rest, cost center</dt>
          <dd>
            <HoursValue hc={summary.restHc} trimZeros unit dimZero={false} />
          </dd>
        </div>
        <div className={styles.line}>
          <dt>Share on projects</dt>
          <dd className={styles.share}>{share === null ? '–' : `${share}%`}</dd>
        </div>
      </dl>
      <SplitBar
        size="md"
        total={100}
        marker={goalPct / 100}
        segments={[{ key: 'share', value: share ?? 0, color: PROJECT_OTHER_COLOR }]}
        label={`Share on projects ${share ?? 0}%, goal about ${goalPct}%`}
      />
      <p className={styles.goal}>Goal about {goalPct}%</p>

      <div className={styles.booking}>
        <span>
          <HoursValue hc={summary.bookedHc} trimZeros dimZero={false} /> h of{' '}
          <HoursValue hc={summary.assignedHc} trimZeros dimZero={false} /> h booked
        </span>
        <Button size="sm" onClick={() => goTo('booking', { date: from })}>
          Book {monthLabel}
        </Button>
      </div>
    </aside>
  )
}
