/**
 * The day panel: a non-modal drawer on the right for everything about one day:
 * "What was this day?" (worked with its clock times, or a whole-day absence),
 * how the figures came about (result), note. It stays open while
 * the user clicks other days; previous / next buttons step through the days.
 */
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { addDays, isoWeekOf, isWeekend } from '@shared/calendar'
import type { IsoDate } from '@shared/types'
import { updateDay, useDayComputed, useDayEntry, useSettings } from '@renderer/data'
import { holidayDisplayName, useFormat, useLanguage, useT } from '@renderer/i18n'
import { Button, confirm, Drawer, IconButton } from '@renderer/ui'
import { dayBadges } from '../logic/dayKinds'
import { closeDayPanel, openDayPanel, useTimesheetUi } from '../state/timesheetUi'
import { DayKindBadges } from '../week/DayKindBadges'
import { DayChoiceSection } from './DayChoiceSection'
import { DayNoteSection } from './DayNoteSection'
import { DayResultSection, NO_INTERVALS } from './DayResultSection'
import styles from './DayPanel.module.css'

/**
 * Width of the drawer: 420 px on large windows, a little narrower (380 px) on
 * a normal 1280 px window so the weeks still fit beside it.
 * TimesheetView keeps the screen clear of it (--ts-panel-w).
 */
export const PANEL_WIDTH = 'clamp(380px, 100vw - 900px, 420px)'

export function DayPanel() {
  const date = useTimesheetUi((s) => s.panelDate)
  if (!date) return null
  return <DayPanelContent date={date} />
}

function DayPanelContent({ date }: { date: IsoDate }) {
  const day = useDayComputed(date)
  const entry = useDayEntry(date)
  const showWeekends = useSettings().ui.showWeekends
  const focusTimes = useTimesheetUi((s) => s.panelFocus === 'times')
  const t = useT()
  const fmt = useFormat()
  const lang = useLanguage()

  const step = (dir: 1 | -1): void => {
    let next = addDays(date, dir)
    while (!showWeekends && isWeekend(next)) next = addDays(next, dir)
    openDayPanel(next)
  }

  const clearDay = async (): Promise<void> => {
    const allocated = day.allocatedHc
    const ok = await confirm({
      title: t('day.panel.clearTitle', { date: fmt.dateLong(date) }),
      message:
        t('day.panel.clearMessage') +
        ' ' +
        (allocated > 0
          ? t('day.panel.keepsProjectHours', { hours: fmt.hours(allocated) })
          : t('day.panel.noProjectHours')),
      confirmLabel: t('day.panel.clearDay'),
      tone: 'danger'
    })
    if (!ok) return
    updateDay(
      date,
      (e) => ({
        ...e,
        intervals: [],
        absence: undefined,
        workedOverrideHc: undefined,
        workedOverrideSource: undefined,
        workedOverrideCoreTimeHc: undefined,
        manualCredit: undefined,
        note: undefined
      }),
      'clearDay'
    )
  }

  const subtitle = (
    <span className={styles.subtitle}>
      <span className={styles.subtitleText}>
        {fmt.weekLabel(isoWeekOf(date).week)}
        {day.holiday && ` · ${holidayDisplayName(day.holiday, lang)}`}
        <DayKindBadges kinds={dayBadges(entry)} className={styles.badges} />
      </span>
      <span className={styles.stepper}>
        <IconButton
          icon={ChevronLeft}
          size="sm"
          label={t('day.panel.previous')}
          onClick={() => step(-1)}
        />
        <IconButton
          icon={ChevronRight}
          size="sm"
          label={t('day.panel.next')}
          onClick={() => step(1)}
        />
      </span>
    </span>
  )

  return (
    <Drawer
      open
      onClose={closeDayPanel}
      title={fmt.dateLong(date)}
      subtitle={subtitle}
      width={PANEL_WIDTH}
      className={styles.panel}
      footer={
        <Button
          variant="ghost"
          size="sm"
          onClick={clearDay}
          disabled={
            !entry ||
            (entry.intervals.length === 0 &&
              !entry.absence &&
              !entry.note &&
              entry.workedOverrideHc === undefined)
          }
        >
          {t('day.panel.clearDay')}
        </Button>
      }
    >
      <div className={styles.body}>
        <DayChoiceSection date={date} entry={entry} day={day} focusTimes={focusTimes} />
        <DayResultSection
          key={`result-${date}`}
          date={date}
          day={day}
          intervals={entry?.intervals ?? NO_INTERVALS}
        />
        <DayNoteSection key={`note-${date}`} date={date} note={entry?.note ?? ''} />
      </div>
    </Drawer>
  )
}
