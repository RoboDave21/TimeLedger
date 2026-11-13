/**
 * The Timesheet screen: always one month. A year strip to pick the month,
 * the month's weeks (collapsed to one line or expanded to the grid), the
 * month panel "October by project" on the right and the day panel.
 * See docs/features/timesheet.md.
 */
import { useEffect, useState, type CSSProperties } from 'react'
import { mondayOf, monthKey, monthOfWeek, shiftMonth, type YearMonth } from '@shared/calendar'
import { goTo, useNav } from '@renderer/app/navStore'
import { ensureHolidayYears, useProjects, useSettings, useToday } from '@renderer/data'
import { Banner, Button, cx } from '@renderer/ui'
import { defaultExpandedWeeks } from './logic/expandedWeeks'
import { MonthHeader } from './month/MonthHeader'
import { MonthPanel } from './month/MonthPanel'
import { useMonthModel } from './month/useMonthModel'
import { YearStrip } from './month/YearStrip'
import { DayPanel } from './panel/DayPanel'
import {
  closeDayPanel,
  expandWeek,
  flashDay,
  NO_IDS,
  setExpandedWeeks,
  useTimesheetUi
} from './state/timesheetUi'
import { TimesheetMenuProvider } from './state/TimesheetMenuProvider'
import { useMonthKeys } from './state/useMonthKeys'
import { TimesheetTopBar } from './TimesheetTopBar'
import { WeekColumnHead } from './week/WeekColumnHead'
import { WeekSection } from './week/WeekSection'
import styles from './TimesheetView.module.css'

/** Width of a narrow weekend column (only when the toggle is off but a weekend has data). */
const EXTRA_WEEKEND_PX = 72
const FLASH_MS = 1700

export function TimesheetView() {
  const today = useToday()
  const params = useNav((s) => s.params)
  const [ym, setYm] = useState<YearMonth>(() => monthOfWeek(params.date ?? today))
  const key = monthKey(ym)
  const model = useMonthModel(ym.year, ym.month)
  const stored = useTimesheetUi((s) => s.expanded[key])
  const expanded = stored ?? NO_IDS
  const showWeekends = useSettings().ui.showWeekends
  const hasProjects = useProjects().length > 0
  const panelOpen = useTimesheetUi((s) => s.panelDate !== null)

  useMonthKeys((dir) => setYm((m) => shiftMonth(m, dir)))

  // Holidays of every shown year must exist (new years get the built-in calendar).
  useEffect(() => {
    ensureHolidayYears([ym.year - 1, ym.year, ym.year + 1])
  }, [ym.year])

  // First visit of a month in this session: open the most useful week.
  const { weekStates } = model
  useEffect(() => {
    if (stored === undefined) setExpandedWeeks(key, defaultExpandedWeeks(weekStates, today))
  }, [stored, key, weekStates, today])

  // "Show this day" requests from other screens: select its month, open its week.
  useEffect(() => {
    const date = params.date
    if (!date) return
    const target = monthOfWeek(date)
    setYm(target)
    expandWeek(monthKey(target), mondayOf(date))
    flashDay(date)
    const scroll = window.setTimeout(() => {
      document
        .querySelector(`[data-week="${mondayOf(date)}"]`)
        ?.scrollIntoView({ block: 'nearest' })
    }, 50)
    const clear = window.setTimeout(() => useTimesheetUi.setState({ flash: null }), FLASH_MS)
    return () => {
      window.clearTimeout(scroll)
      window.clearTimeout(clear)
    }
  }, [params])

  // The day panel belongs to this screen: close it when the screen is left.
  useEffect(() => closeDayPanel, [])

  const listStyle = {
    '--ts-day-count': showWeekends ? 7 : 5,
    '--ts-extra-w': `${EXTRA_WEEKEND_PX}px`,
    '--ts-reserve': !showWeekends && model.weekendData ? `${2 * EXTRA_WEEKEND_PX}px` : '0px'
  } as CSSProperties

  return (
    <TimesheetMenuProvider>
      <TimesheetTopBar />
      <div className={styles.view}>
        <div className={styles.strip}>
          <YearStrip
            selected={ym}
            current={monthOfWeek(today)}
            onSelect={setYm}
            onToday={() => setYm(monthOfWeek(today))}
          />
        </div>
        {!hasProjects && (
          <Banner
            className={styles.banner}
            tone="info"
            title="Add projects to assign your hours"
            action={
              <span className={styles.bannerActions}>
                <Button size="sm" onClick={() => goTo('projects')}>
                  Projects
                </Button>
                <Button size="sm" onClick={() => goTo('import')}>
                  Import
                </Button>
              </span>
            }
          >
            The timesheet shows your times already. To distribute the hours, create projects or
            import them from your old workbook.
          </Banner>
        )}
        <div className={cx(styles.body, panelOpen && styles.withPanel)}>
          <div className={styles.main}>
            <MonthHeader
              year={ym.year}
              month={ym.month}
              anyCollapsed={model.mondays.some((m) => !expanded.includes(m))}
              onExpandAll={() => setExpandedWeeks(key, model.mondays)}
              onCollapseAll={() => setExpandedWeeks(key, [])}
            />
            <div className={styles.weeks} style={listStyle}>
              <WeekColumnHead />
              {model.mondays.map((monday) => (
                <WeekSection
                  key={monday}
                  monday={monday}
                  expanded={expanded.includes(monday)}
                  monthKey={key}
                  month={ym.month}
                  colors={model.colors}
                />
              ))}
            </div>
          </div>
          <div className={styles.side}>
            <MonthPanel model={model} />
          </div>
        </div>
      </div>
      <DayPanel />
    </TimesheetMenuProvider>
  )
}
