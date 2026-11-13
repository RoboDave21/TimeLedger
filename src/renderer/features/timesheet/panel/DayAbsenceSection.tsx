/**
 * "Absence" in the day panel: None / Vacation / Sick / Flextime off, optionally
 * for only part of the day. Old data with "other paid" leave shows it as
 * "Other absence" (it can be cleared, but not newly chosen).
 */
import type { DayComputed } from '@shared/rules'
import type { AbsenceType, DayEntry, IsoDate } from '@shared/types'
import { setAbsence } from '@renderer/data'
import { Field, HoursInput, SegmentedControl } from '@renderer/ui'
import { ABSENCE_LABELS, CHOOSABLE_ABSENCES } from '../logic/dayKinds'
import styles from './DayPanel.module.css'

type Choice = AbsenceType | 'none'

function options(current: AbsenceType | undefined): { value: Choice; label: string }[] {
  const types =
    current && !CHOOSABLE_ABSENCES.includes(current)
      ? [...CHOOSABLE_ABSENCES, current]
      : CHOOSABLE_ABSENCES
  return [
    { value: 'none', label: 'None' },
    ...types.map((type) => ({ value: type, label: ABSENCE_LABELS[type] }))
  ]
}

export interface DayAbsenceSectionProps {
  date: IsoDate
  entry: DayEntry | undefined
  day: DayComputed
}

export function DayAbsenceSection({ date, entry, day }: DayAbsenceSectionProps) {
  const absence = entry?.absence
  return (
    <section className={styles.section}>
      <h4 className={styles.sectionTitle}>Absence</h4>
      <SegmentedControl<Choice>
        size="sm"
        aria-label="Absence"
        value={absence?.type ?? 'none'}
        onChange={(v) => setAbsence(date, v === 'none' ? undefined : { type: v, hc: absence?.hc })}
        options={options(absence?.type)}
      />
      {absence && (
        <Field
          label="Only part of the day"
          optional
          hint={
            absence.hc === undefined
              ? 'Empty = the whole day (the day’s target hours).'
              : 'Hours covered by the absence; the rest comes from your times.'
          }
        >
          <HoursInput
            size="sm"
            value={absence.hc ?? null}
            placeholder={day.targetHc > 0 ? `whole day` : undefined}
            onCommit={(hc) => setAbsence(date, { type: absence.type, hc: hc ?? undefined })}
            className={styles.partial}
          />
        </Field>
      )}
    </section>
  )
}
