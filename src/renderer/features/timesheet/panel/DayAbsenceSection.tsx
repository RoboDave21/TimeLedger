/**
 * "Absence" in the day panel: None / Vacation / Sick / Flextime off, optionally
 * for only part of the day. Old data with "other paid" leave shows it as
 * "Other absence" (it can be cleared, but not newly chosen). A whole-day
 * absence can be extended to several days ("Several days...", AbsenceRange).
 */
import type { DayComputed } from '@shared/rules'
import type { AbsenceType, DayEntry, IsoDate, Language } from '@shared/types'
import { setAbsence } from '@renderer/data'
import { translate, useLanguage, useT } from '@renderer/i18n'
import { Field, HoursInput, SegmentedControl } from '@renderer/ui'
import { absenceLabel, CHOOSABLE_ABSENCES } from '../logic/dayKinds'
import { AbsenceRange } from './AbsenceRange'
import styles from './DayPanel.module.css'

type Choice = AbsenceType | 'none'

function options(
  lang: Language,
  current: AbsenceType | undefined
): { value: Choice; label: string }[] {
  const types =
    current && !CHOOSABLE_ABSENCES.includes(current)
      ? [...CHOOSABLE_ABSENCES, current]
      : CHOOSABLE_ABSENCES
  return [
    { value: 'none', label: translate(lang, 'common.none') },
    ...types.map((type) => ({ value: type, label: absenceLabel(lang, type) }))
  ]
}

export interface DayAbsenceSectionProps {
  date: IsoDate
  entry: DayEntry | undefined
  day: DayComputed
}

export function DayAbsenceSection({ date, entry, day }: DayAbsenceSectionProps) {
  const absence = entry?.absence
  const lang = useLanguage()
  const t = useT()
  return (
    <section className={styles.section}>
      <h4 className={styles.sectionTitle}>{t('day.absence.title')}</h4>
      <SegmentedControl<Choice>
        size="sm"
        aria-label={t('day.absence.title')}
        value={absence?.type ?? 'none'}
        onChange={(v) => setAbsence(date, v === 'none' ? undefined : { type: v, hc: absence?.hc })}
        options={options(lang, absence?.type)}
      />
      {absence && (
        <Field
          label={t('day.absence.partOfDay')}
          optional
          hint={
            absence.hc === undefined ? t('day.absence.wholeDayHint') : t('day.absence.hoursHint')
          }
        >
          <HoursInput
            size="sm"
            value={absence.hc ?? null}
            placeholder={day.targetHc > 0 ? t('day.absence.wholeDay') : undefined}
            aria-label={t('day.absence.hoursField', { type: absenceLabel(lang, absence.type) })}
            onCommit={(hc) => setAbsence(date, { type: absence.type, hc: hc ?? undefined })}
            className={styles.partial}
          />
        </Field>
      )}
      {absence && absence.hc === undefined && CHOOSABLE_ABSENCES.includes(absence.type) && (
        <AbsenceRange key={`${date}-${absence.type}`} date={date} type={absence.type} />
      )}
    </section>
  )
}
