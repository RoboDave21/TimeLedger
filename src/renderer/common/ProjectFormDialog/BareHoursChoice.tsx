/**
 * In the project dialog, when a project with hours on the project itself
 * gets its first sub-positions: "This project already has 12.00 h on the
 * project itself ... Where should they go?" with a choice of its new
 * sub-positions or "Keep them on 'Without sub-position'". Nothing is chosen
 * at first, and saving waits for a choice - nothing moves unasked.
 */
import type { BareHours } from '@shared/projects'
import { normalizeEnding } from '@shared/projects'
import type { SubPosition } from '@shared/types'
import { useFormat, useT } from '@renderer/i18n'
import { Field, Select } from '@renderer/ui'
import styles from './ProjectFormDialog.module.css'

/** The choice value "leave the hours on the project itself". */
export const KEEP_BARE = '__keep'

export interface BareHoursChoiceProps {
  bare: BareHours
  /** The sub-positions as typed in the dialog (rows without an ending are not offered). */
  subs: SubPosition[]
  value: string
  onChange: (value: string) => void
  invalid: boolean
}

/** The choice still fits the rows: a sub-position that is there, or "keep"; else nothing chosen. */
export function validBareChoice(value: string, subs: SubPosition[]): string {
  if (value === KEEP_BARE) return value
  return subs.some((s) => s.id === value && s.ending.trim()) ? value : ''
}

export function BareHoursChoice({ bare, subs, value, onChange, invalid }: BareHoursChoiceProps) {
  const t = useT()
  const fmt = useFormat()
  const options = [
    ...subs
      .filter((s) => s.ending.trim())
      .map((s) => ({
        value: s.id,
        label: s.name.trim()
          ? `${s.name.trim()} (${normalizeEnding(s.ending)})`
          : normalizeEnding(s.ending)
      })),
    { value: KEEP_BARE, label: t('subPositions.bare.keep') }
  ]
  return (
    <div className={styles.bare} role="group" aria-label={t('subPositions.bare.title')}>
      <p className={styles.bareText}>
        {t('subPositions.bare.text', { hours: fmt.hours(bare.hc) })}
        {bare.bookedHc > 0 &&
          ` ${t('subPositions.bare.booked', { hours: fmt.hours(bare.bookedHc) })}`}
      </p>
      <Field label={t('subPositions.bare.moveTo')}>
        <Select
          value={value}
          onChange={onChange}
          options={options}
          placeholder={t('subPositions.bare.placeholder')}
          invalid={invalid}
        />
      </Field>
    </div>
  )
}
