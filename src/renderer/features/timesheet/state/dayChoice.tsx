/**
 * Answers "What was this day?" for a day (day panel, day right-click menu):
 * - Worked: removes a whole-day absence (a part-day absence stays).
 * - Vacation / Sick / Flextime off: sets the whole-day absence at once on a
 *   day without clock times and project hours. Where those are entered it
 *   never switches silently: it asks first, naming what is there, and only
 *   "delete and set" removes them (one undo step that restores everything).
 * `removeWorkForAbsence` is the same question for old data that already has
 * both (whole-day absence and times): it keeps the absence and removes the
 * times after confirming.
 */
import { getDayEntry, hasWorkEntries } from '@shared/rules'
import type { AbsenceType, IsoDate } from '@shared/types'
import { getData, setAbsence, setWholeDayAbsence } from '@renderer/data'
import { currentT, getLanguage, translate } from '@renderer/i18n'
import { confirm } from '@renderer/ui'
import {
  dayChoiceOf,
  noWorkSentence,
  workEntriesOf,
  workEntriesSentence,
  type DayChoice
} from '../logic/dayChoice'
import { absenceLabel } from '../logic/dayKinds'
import { SwitchMessage } from '../panel/SwitchMessage'

/** Sets the answer of the day; resolves to false when the user cancelled. */
export async function chooseDay(date: IsoDate, choice: DayChoice): Promise<boolean> {
  const entry = getDayEntry(getData(), date)
  if (choice === dayChoiceOf(entry)) return true
  if (choice === 'worked') return setAbsence(date, undefined) || true
  if (!hasWorkEntries(entry)) return setAbsence(date, { type: choice }) || true
  return confirmAndSet(date, choice)
}

/** Old data: a whole-day absence with times or project hours. Asks, then removes them. */
export function removeWorkForAbsence(date: IsoDate, type: AbsenceType): Promise<boolean> {
  return confirmAndSet(date, type)
}

async function confirmAndSet(date: IsoDate, type: AbsenceType): Promise<boolean> {
  const lang = getLanguage()
  const t = currentT()
  const entry = getDayEntry(getData(), date)
  const work = workEntriesOf(lang, entry)
  const name = absenceLabel(lang, type)
  const help =
    type === 'flextime'
      ? t('day.absence.partHelpFlextime')
      : t('day.absence.partHelp', { type: name })
  const confirmKey =
    work.times && work.projectHc > 0
      ? 'day.absence.confirmBoth'
      : work.times
        ? 'day.absence.confirmTimes'
        : 'day.absence.confirmProjects'
  const ok = await confirm({
    title: t('day.absence.switchTitle', { type: name }),
    message: (
      <SwitchMessage
        text={`${workEntriesSentence(lang, work)} ${noWorkSentence(lang, type)}`}
        help={help}
      />
    ),
    confirmLabel: translate(lang, confirmKey, { type: name }),
    cancelLabel: t('common.cancel'),
    tone: 'danger'
  })
  if (!ok) return false
  setWholeDayAbsence(date, type)
  return true
}
