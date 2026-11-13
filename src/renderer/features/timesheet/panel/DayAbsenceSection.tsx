/** "Absence" in the day panel: none / vacation / sick / flextime day / paid leave, optionally partial. */
import type { DayComputed } from '@shared/rules'
import type { AbsenceType, DayEntry, IsoDate } from '@shared/types'
import { setAbsence } from '@renderer/data'
import { Field, HoursInput, SegmentedControl } from '@renderer/ui'
import { ABSENCE_LABELS } from '../logic/dayTexts'
import styles from './DayPanel.module.css'

type Choice = AbsenceType | 'none'

const OPTIONS: { value: Choice; label: string }[] = [
  { value: 'none', label: 'None' },
  ...(Object.keys(ABSENCE_LABELS) as AbsenceType[]).map((type) => ({
    value: type,
    label: ABSENCE_LABELS[type]
  }))
]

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
        options={OPTIONS}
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
