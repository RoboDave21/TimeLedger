/**
 * The Timesheet screen: a scrolling list of week cards (oldest at the top,
 * more weeks load at both ends), the controls in the top bar and the day
 * panel on the right. See docs/features/timesheet.md.
 */
import { useEffect, useRef, type CSSProperties } from 'react'
import { addDays, mondayOf, yearOf } from '@shared/calendar'
import { goTo, useNav } from '@renderer/app/navStore'
import { ensureHolidayYears, useProjects, useSettings, useToday } from '@renderer/data'
import { Banner, Button, cx } from '@renderer/ui'
import { windowEnd } from './logic/weekWindow'
import { DayPanel } from './panel/DayPanel'
import { closeDayPanel, flashDay, useTimesheetUi } from './state/timesheetUi'
import { TimesheetMenuProvider } from './state/TimesheetMenuProvider'
import { useWeekScroller } from './state/useWeekScroller'
import { useWindowFigures } from './state/useWindowFigures'
import { TimesheetTopBar } from './TimesheetTopBar'
import { WeekCard } from './week/WeekCard'
import styles from './TimesheetView.module.css'

/** Width of a narrow weekend column (only when the toggle is off but a weekend has data). */
const EXTRA_WEEKEND_PX = 72
const FLASH_MS = 1700

export function TimesheetView() {
  const today = useToday()
  const params = useNav((s) => s.params)
  const initialDate = useRef(params.date ?? today).current
  const scroller = useWeekScroller(initialDate)
  const { win, scrollToDate } = scroller
  const figures = useWindowFigures(win)
  const showWeekends = useSettings().ui.showWeekends
  const hasProjects = useProjects().length > 0
  const panelOpen = useTimesheetUi((s) => s.panelDate !== null)

  // Holidays of every shown year must exist (new years get the built-in calendar).
  const firstYear = yearOf(win.first)
  const lastYear = yearOf(windowEnd(win))
  useEffect(() => {
    const years = []
    for (let y = firstYear; y <= lastYear; y++) years.push(y)
    ensureHolidayYears(years)
  }, [firstYear, lastYear])

  // "Show this day" requests from other screens (e.g. the "To assign" chip).
  useEffect(() => {
    const date = params.date
    if (!date) return
    scrollToDate(date)
    flashDay(date)
    const timer = window.setTimeout(() => useTimesheetUi.setState({ flash: null }), FLASH_MS)
    return () => window.clearTimeout(timer)
  }, [params, scrollToDate])

  // The panel belongs to this screen: close it when the screen is left.
  useEffect(() => closeDayPanel, [])

  const step = (dir: 1 | -1): void => {
    const top = scroller.topWeek()
    if (!top) return scrollToDate(addDays(mondayOf(today), 7 * dir))
    // A week scrolled half out of view: "previous" first shows its top.
    scrollToDate(top.partial && dir === -1 ? top.monday : addDays(top.monday, 7 * dir))
  }

  const mondays = Array.from({ length: win.count }, (_, i) => addDays(win.first, 7 * i))
  const listStyle = {
    '--ts-day-count': showWeekends ? 7 : 5,
    '--ts-extra-w': `${EXTRA_WEEKEND_PX}px`,
    '--ts-reserve': !showWeekends && figures.anyWeekendData ? `${2 * EXTRA_WEEKEND_PX}px` : '0px'
  } as CSSProperties

  return (
    <TimesheetMenuProvider>
      <TimesheetTopBar
        onPrev={() => step(-1)}
        onNext={() => step(1)}
        onToday={() => scrollToDate(today)}
        onJump={(date) => scrollToDate(date)}
      />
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
          The timesheet shows your times already. To distribute the hours, create projects or import
          them from your old workbook.
        </Banner>
      )}
      <div
        ref={scroller.listRef}
        className={cx(styles.list, panelOpen && styles.withPanel)}
        style={listStyle}
      >
        <div ref={scroller.topSentinel} className={styles.sentinel} aria-hidden />
        {mondays.map((monday) => (
          <WeekCard key={monday} monday={monday} flexEndHc={figures.balances.get(monday)} />
        ))}
        <div ref={scroller.bottomSentinel} className={styles.sentinel} aria-hidden />
      </div>
      <DayPanel />
    </TimesheetMenuProvider>
  )
}
