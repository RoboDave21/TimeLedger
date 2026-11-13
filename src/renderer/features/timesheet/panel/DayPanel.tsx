/**
 * The day panel: a non-modal drawer on the right for everything about one day
 * (times, absence, how the worked hours came about, note). It stays open while
 * the user clicks other days; previous / next buttons step through the days.
 */
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { addDays, formatDateLong, isoWeekOf, isWeekend } from '@shared/calendar'
import type { IsoDate } from '@shared/types'
import { formatHc } from '@shared/util'
import { updateDay, useDayComputed, useDayEntry, useSettings } from '@renderer/data'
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

  const step = (dir: 1 | -1): void => {
    let next = addDays(date, dir)
    while (!showWeekends && isWeekend(next)) next = addDays(next, dir)
    openDayPanel(next)
  }

  const clearDay = async (): Promise<void> => {
    const allocated = day.allocatedHc
    const ok = await confirm({
      title: `Clear ${formatDateLong(date)}?`,
      message:
        'Removes the clock times, the absence, manually entered worked hours and the note of this day. ' +
        (allocated > 0
          ? `The project hours (${formatHc(allocated)} h) are kept.`
          : 'There are no project hours on this day.'),
      confirmLabel: 'Clear day',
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
      'Clear day'
    )
  }

  const subtitle = (
    <span className={styles.subtitle}>
      <span className={styles.subtitleText}>
        Week {isoWeekOf(date).week}
        {day.holiday && ` · ${day.holiday.name}`}
        <DayKindBadges kinds={dayBadges(entry)} className={styles.badges} />
      </span>
      <span className={styles.stepper}>
        <IconButton icon={ChevronLeft} size="sm" label="Previous day" onClick={() => step(-1)} />
        <IconButton icon={ChevronRight} size="sm" label="Next day" onClick={() => step(1)} />
      </span>
    </span>
  )

  return (
    <Drawer
      open
      onClose={closeDayPanel}
      title={formatDateLong(date)}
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
          Clear day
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
