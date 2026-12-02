/**
 * The Timesheet screen: always one month. A year strip to pick the month,
 * the month's weeks (collapsed to one line or expanded to the grid), the
 * "Whole month" card below them, the month panel "October by project" on the right and the day panel.
 * See docs/features/timesheet.md.
 */
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { monthKey, monthOf, segmentStartOf, shiftMonth, type YearMonth } from '@shared/calendar'
import { goTo, useNav, useNavSnapshot } from '@renderer/app/navStore'
import { ensureHolidayYears, useProjects, useSettings, useToday } from '@renderer/data'
import { useT } from '@renderer/i18n'
import { Banner, Button, cx } from '@renderer/ui'
import { defaultExpandedWeeks } from './logic/expandedWeeks'
import { MonthHeader } from './month/MonthHeader'
import { MonthPanel } from './month/MonthPanel'
import { MonthCard } from './monthCard/MonthCard'
import { useMonthModel } from './month/useMonthModel'
import { YearStrip } from './month/YearStrip'
import { DayPanel, PANEL_WIDTH } from './panel/DayPanel'
import {
  closeDayPanel,
  expandWeek,
  flashDay,
  leaveTimesheet,
  NO_IDS,
  setExpandedWeeks,
  useTimesheetUi
} from './state/timesheetUi'
import { TimesheetMenuProvider } from './state/TimesheetMenuProvider'
import { useMonthKeys } from './state/useMonthKeys'
import { TimesheetTopBar } from './TimesheetTopBar'
import { WeekSection } from './week/WeekSection'
import styles from './TimesheetView.module.css'

/** Width of a narrow weekend column (only when the toggle is off but a weekend has data). */
const EXTRA_WEEKEND_PX = 72
const FLASH_MS = 1700

export function TimesheetView() {
  const today = useToday()
  const params = useNav((s) => s.params)
  // The sidebar, Back and Forward bring back the month the screen showed when
  // it was left (`restore`); a link asks for a day's month; else today's.
  const [ym, setYm] = useState<YearMonth>(
    () => (params.restore as YearMonth | undefined) ?? monthOf(params.date ?? today)
  )
  useNavSnapshot('timesheet', () => ({ restore: ym }))
  const key = monthKey(ym)
  const model = useMonthModel(ym.year, ym.month)
  const stored = useTimesheetUi((s) => s.expanded[key])
  const expanded = stored ?? NO_IDS
  const showWeekends = useSettings().ui.showWeekends
  const hasProjects = useProjects().length > 0
  const panelDate = useTimesheetUi((s) => s.panelDate)
  const panelOpen = panelDate !== null
  const t = useT()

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
    const target = monthOf(date)
    const start = segmentStartOf(date)
    setYm(target)
    expandWeek(monthKey(target), start)
    flashDay(date, params.wholeWeek === true)
    const scroll = window.setTimeout(() => {
      document.querySelector(`[data-week="${start}"]`)?.scrollIntoView({ block: 'nearest' })
    }, 50)
    const clear = window.setTimeout(() => useTimesheetUi.setState({ flash: null }), FLASH_MS)
    return () => {
      window.clearTimeout(scroll)
      window.clearTimeout(clear)
    }
  }, [params])

  // The day in the panel stays in view: on a small window the week list scrolls
  // sideways next to the panel (after the layout has made room for it). When
  // the screen comes back with the panel open, only sideways: the page keeps
  // the scroll position it was left with.
  const returnedTo = useRef(panelDate)
  useEffect(() => {
    if (panelDate !== returnedTo.current) returnedTo.current = null
    const sidewaysOnly = panelDate !== null && panelDate === returnedTo.current
    if (!panelDate) return
    const id = window.setTimeout(() => {
      const cell = document.querySelector(`[data-day="${panelDate}"]`)
      const page = cell?.closest('main')
      const top = page?.scrollTop ?? 0
      cell?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
      if (sidewaysOnly && page) page.scrollTop = top
    }, 50)
    return () => window.clearTimeout(id)
  }, [panelDate])

  // The day panel stays open while other screens are visited, but a link that
  // asks for a day arrives without it (the panel showed some other day).
  useLayoutEffect(() => {
    if (useNav.getState().params.date) closeDayPanel()
    return leaveTimesheet
  }, [])

  const listStyle = {
    '--ts-day-count': showWeekends ? 7 : 5,
    '--ts-extra-w': `${EXTRA_WEEKEND_PX}px`,
    '--ts-reserve': !showWeekends && model.weekendData ? `${2 * EXTRA_WEEKEND_PX}px` : '0px'
  } as CSSProperties
  const viewStyle = { '--ts-panel-w': PANEL_WIDTH } as CSSProperties

  return (
    <TimesheetMenuProvider>
      <TimesheetTopBar />
      <div className={cx(styles.view, panelOpen && styles.withPanel)} style={viewStyle}>
        <div className={styles.strip}>
          <YearStrip
            selected={ym}
            current={monthOf(today)}
            onSelect={setYm}
            onToday={() => setYm(monthOf(today))}
          />
        </div>
        {!hasProjects && (
          <Banner
            className={styles.banner}
            tone="info"
            title={t('timesheet.noProjectsTitle')}
            action={
              <span className={styles.bannerActions}>
                <Button size="sm" onClick={() => goTo('projects')}>
                  {t('shell.views.projects')}
                </Button>
                <Button size="sm" onClick={() => goTo('import')}>
                  {t('shell.views.import')}
                </Button>
              </span>
            }
          >
            {t('timesheet.noProjectsText')}
          </Banner>
        )}
        <div className={styles.body}>
          <div className={styles.main}>
            <MonthHeader
              year={ym.year}
              month={ym.month}
              segments={model.segments}
              anyCollapsed={model.starts.some((s) => !expanded.includes(s))}
              onExpandAll={() => setExpandedWeeks(key, model.starts)}
              onCollapseAll={() => setExpandedWeeks(key, [])}
            />
            <div className={styles.weeks} style={listStyle}>
              <div className={styles.weeksInner}>
                {model.segments.map((segment) => (
                  <WeekSection
                    key={segment.range.from}
                    segment={segment}
                    expanded={expanded.includes(segment.range.from)}
                    monthKey={key}
                    colors={model.colors}
                  />
                ))}
                <MonthCard model={model} monthKey={key} />
              </div>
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
