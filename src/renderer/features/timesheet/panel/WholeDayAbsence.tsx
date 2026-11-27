/**
 * What a whole-day absence means, in one line: "Whole day vacation · 8.50 h
 * from the vacation account" (flextime off and short-time work: "... from
 * the flextime account"; sick: no account; training: "... count as worked").
 * Short-time work and training add one quiet sentence on what that means. Old data that has clock times or project hours on such
 * a day as well gets a quiet note that explains the conflict and offers to
 * delete them (the note names them; one undo step). Nothing is ever deleted
 * on load.
 */
import { hasWorkEntries, type DayComputed } from '@shared/rules'
import type { AbsenceType, DayEntry, IsoDate } from '@shared/types'
import { useFormat, useLanguage, useT } from '@renderer/i18n'
import { Button } from '@renderer/ui'
import { noWorkSentence, workEntriesOf, workEntriesSentence } from '../logic/dayChoice'
import { absenceLabel } from '../logic/dayKinds'
import { removeWorkForAbsence } from '../state/dayChoice'
import styles from './DayPanel.module.css'

export interface WholeDayAbsenceProps {
  date: IsoDate
  entry: DayEntry | undefined
  day: DayComputed
  type: AbsenceType
}

export function WholeDayAbsence({ date, entry, day, type }: WholeDayAbsenceProps) {
  const lang = useLanguage()
  const t = useT()
  const fmt = useFormat()
  const name = absenceLabel(lang, type)
  const hours = fmt.hours(day.targetHc)
  const meaning =
    day.targetHc === 0
      ? t('day.absence.wholeDayNoTarget', { type: name })
      : type === 'vacation'
        ? t('day.absence.wholeDayVacation', { hours })
        : type === 'flextime'
          ? t('day.absence.wholeDayFlextime', { hours })
          : type === 'shortTime'
            ? t('day.absence.wholeDayShortTime', { hours })
            : type === 'training'
              ? t('day.absence.wholeDayTraining', { hours })
              : type === 'sick'
                ? t('day.absence.wholeDaySick')
                : t('day.absence.wholeDayOther', { type: name })
  const explain =
    type === 'shortTime'
      ? t('day.absence.shortTimeMeaning')
      : type === 'training'
        ? t('day.absence.trainingMeaning')
        : null
  const work = hasWorkEntries(entry, type) ? workEntriesOf(lang, entry, type) : null
  const removeKey = !work
    ? null
    : work.times && work.projectHc > 0
      ? 'day.absence.removeBoth'
      : work.times
        ? 'day.absence.removeTimes'
        : work.projectHc === 0 && work.takenHc !== null
          ? 'day.absence.removeTaken'
          : 'day.absence.removeProjects'
  return (
    <section className={styles.section}>
      <p className={styles.meaning}>{meaning}</p>
      {explain && <p className={styles.meaningNote}>{explain}</p>}
      {work && removeKey && (
        <div className={styles.missing} role="note">
          <p className={styles.missingText}>
            {workEntriesSentence(lang, work)} {noWorkSentence(lang, type)}{' '}
            {(work.times || (work.projectHc === 0 && work.takenHc !== null)) &&
              t('day.absence.oldConflictEffect')}
          </p>
          <div className={styles.sectionActions}>
            <Button variant="danger" size="sm" onClick={() => removeWorkForAbsence(date, type)}>
              {t(removeKey)}
            </Button>
          </div>
        </div>
      )}
    </section>
  )
}
