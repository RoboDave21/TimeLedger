/**
 * Right-click menu of a day in the week grid: Office / Home office / Business
 * trip (switch the kind of all work intervals of the day, training ones too;
 * passive travel time stays; training is no longer offered), Vacation, Sick, Flextime off (each with the dot of its
 * kind's colour), Clear absence, Open details. Labels come from logic/dayKinds.ts. An absence is
 * set as in the day panel (`chooseDay`): on a day with clock times or
 * project hours it opens the day panel with the notice "... will be
 * deleted" instead of switching silently.
 */
import type { DayEntry, IntervalKind, IsoDate, Language } from '@shared/types'
import { setAbsence, setIntervals } from '@renderer/data'
import { chooseDay } from '../state/dayChoice'
import { translate } from '@renderer/i18n'
import type { MenuEntry } from '@renderer/ui'
import {
  ABSENCE_KIND,
  absenceLabel,
  CHOOSABLE_ABSENCES,
  dayKindLabel,
  isWorkInterval,
  OFFERED_WORK_KINDS,
  workKindOf,
  type SwitchableWorkKind
} from '../logic/dayKinds'
import { kindMark } from '../logic/kindTones'
import { openDayPanel } from '../state/timesheetUi'

const checked = (on: boolean, label: string): string => (on ? `${label} ✓` : label)

export function dayMenu(lang: Language, date: IsoDate, entry: DayEntry | undefined): MenuEntry[] {
  const intervals = entry?.intervals ?? []
  const hasWork = intervals.some((iv) => isWorkInterval(iv.kind))
  const work = workKindOf(entry)
  const absence = entry?.absence?.type
  const setWork = (kind: IntervalKind): void => {
    setIntervals(
      date,
      intervals.map((iv) => (isWorkInterval(iv.kind) ? { ...iv, kind } : iv))
    )
  }
  const workItem = (kind: SwitchableWorkKind): MenuEntry => ({
    label: checked(work === kind, dayKindLabel(lang, kind)),
    disabled: !hasWork,
    onSelect: () => setWork(kind)
  })
  return [
    ...OFFERED_WORK_KINDS.map(workItem),
    { type: 'separator' },
    ...CHOOSABLE_ABSENCES.map((type) => ({
      label: checked(absence === type, absenceLabel(lang, type)),
      dot: kindMark(ABSENCE_KIND[type]).dot,
      onSelect: () => chooseDay(date, type)
    })),
    {
      label: translate(lang, 'timesheet.dayMenu.clearAbsence'),
      disabled: !absence,
      onSelect: () => setAbsence(date, undefined)
    },
    { type: 'separator' },
    { label: translate(lang, 'timesheet.dayMenu.openDetails'), onSelect: () => openDayPanel(date) }
  ]
}
