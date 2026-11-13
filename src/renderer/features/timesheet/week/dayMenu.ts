/**
 * Right-click menu of a day in the week grid: Office / Home office (switch the
 * kind of all work intervals of the day), Vacation, Sick, Flextime off, Clear
 * absence, Open details. Labels come from logic/dayKinds.ts.
 */
import type { DayEntry, IntervalKind, IsoDate } from '@shared/types'
import { setAbsence, setIntervals } from '@renderer/data'
import type { MenuEntry } from '@renderer/ui'
import {
  ABSENCE_LABELS,
  CHOOSABLE_ABSENCES,
  DAY_KIND_LABELS,
  isWorkInterval,
  workKindOf
} from '../logic/dayKinds'
import { openDayPanel } from '../state/timesheetUi'

const checked = (on: boolean, label: string): string => (on ? `${label} ✓` : label)

export function dayMenu(date: IsoDate, entry: DayEntry | undefined): MenuEntry[] {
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
  const workItem = (kind: 'office' | 'homeoffice'): MenuEntry => ({
    label: checked(work === kind, DAY_KIND_LABELS[kind]),
    disabled: !hasWork,
    onSelect: () => setWork(kind)
  })
  return [
    workItem('office'),
    workItem('homeoffice'),
    { type: 'separator' },
    ...CHOOSABLE_ABSENCES.map((type) => ({
      label: checked(absence === type, ABSENCE_LABELS[type]),
      onSelect: () => setAbsence(date, { type })
    })),
    { label: 'Clear absence', disabled: !absence, onSelect: () => setAbsence(date, undefined) },
    { type: 'separator' },
    { label: 'Open details', onSelect: () => openDayPanel(date) }
  ]
}
