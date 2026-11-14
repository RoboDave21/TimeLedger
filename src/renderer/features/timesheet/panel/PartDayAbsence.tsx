/**
 * Below the clock times of a worked day: a part-day absence as one line
 * ("Vacation [4.25] h  x", hours editable, removable) and, when hours are
 * missing on the target, a quiet note "4.25 h are missing on the target."
 * with "Enter as vacation" / "Enter as sick" - a click stores exactly the
 * missing hours (added to a part-day absence of the same kind) - and "Without
 * an entry they come off the flextime account." The rule for the note is
 * `missingHoursHc` (logic/dayChoice.ts). Old part-day flextime / other
 * absences are shown and removable the same way; they are not offered any
 * more (missing hours go to flextime by themselves).
 */
import { X } from 'lucide-react'
import type { DayComputed } from '@shared/rules'
import type { DayEntry, Hc, IsoDate } from '@shared/types'
import { setAbsence, useToday } from '@renderer/data'
import { useFormat, useLanguage, useT } from '@renderer/i18n'
import { Button, HoursInput, IconButton } from '@renderer/ui'
import { missingHoursChoices, missingHoursHc } from '../logic/dayChoice'
import { absenceLabel } from '../logic/dayKinds'
import styles from './DayPanel.module.css'

export interface PartDayAbsenceProps {
  date: IsoDate
  entry: DayEntry | undefined
  day: DayComputed
}

export function PartDayAbsence({ date, entry, day }: PartDayAbsenceProps) {
  const today = useToday()
  const lang = useLanguage()
  const t = useT()
  const fmt = useFormat()
  const absence = entry?.absence?.hc !== undefined ? entry.absence : undefined
  const missing = missingHoursHc(day, entry, today)
  if (!absence && missing === 0) return null

  const add = (type: 'vacation' | 'sick'): void => {
    const current: Hc = absence?.type === type ? (absence.hc ?? 0) : 0
    setAbsence(date, { type, hc: current + missing })
  }

  return (
    <section className={styles.section}>
      {absence && (
        <div className={styles.partLine}>
          <span className={styles.partLabel}>{absenceLabel(lang, absence.type)}</span>
          <HoursInput
            size="sm"
            value={absence.hc ?? null}
            aria-label={t('day.absence.partialField', { type: absenceLabel(lang, absence.type) })}
            onCommit={(hc) => setAbsence(date, hc ? { type: absence.type, hc } : undefined)}
            className={styles.partial}
          />
          <span className={styles.unit}>h</span>
          <IconButton
            icon={X}
            size="sm"
            label={t('day.absence.partialRemove', { type: absenceLabel(lang, absence.type) })}
            onClick={() => setAbsence(date, undefined)}
          />
        </div>
      )}
      {missing > 0 && (
        <div className={styles.missing} role="note">
          <p className={styles.missingText}>
            {t('day.absence.missing', { hours: fmt.hours(missing) })}
          </p>
          {missingHoursChoices(entry).length > 0 && (
            <div className={styles.sectionActions}>
              {missingHoursChoices(entry).map((type) => (
                <Button key={type} size="sm" onClick={() => add(type)}>
                  {t(type === 'vacation' ? 'day.absence.asVacation' : 'day.absence.asSick')}
                </Button>
              ))}
            </div>
          )}
          <p className={styles.hint}>{t('day.absence.missingFlextime')}</p>
        </div>
      )}
    </section>
  )
}
