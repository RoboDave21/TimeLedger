/**
 * The day panel: a non-modal drawer on the right for everything about one day
 * (times, absence, how the worked hours came about, note). It stays open while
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
import { DayAbsenceSection } from './DayAbsenceSection'
import { DayNoteSection } from './DayNoteSection'
import { DayResultSection, NO_INTERVALS } from './DayResultSection'
import { DayTimesSection } from './DayTimesSection'
import styles from './DayPanel.module.css'

/** Width of the drawer; TimesheetView.module.css keeps the cards clear of it (--ts-panel-w). */
const PANEL_WIDTH = 420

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
        <DayTimesSection key={`times-${date}`} date={date} entry={entry} autoFocus={focusTimes} />
        <DayAbsenceSection key={`absence-${date}`} date={date} entry={entry} day={day} />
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
