/**
 * The small optional field "Document number" in the "Mark as booked"
 * question: the SAP document number (Belegnummer), to look the booking up
 * in SAP later. The question is a plain `confirm()`, so the typed text is
 * kept in a holder the command reads after "Mark as booked".
 */
import { useT } from '@renderer/i18n'
import { Field, TextInput } from '@renderer/ui'
import styles from './parts.module.css'

export interface DocumentNoHolder {
  value: string
}

export function DocumentNoField({ holder }: { holder: DocumentNoHolder }) {
  const t = useT()
  return (
    <Field
      className={styles.documentNoField}
      label={t('booking.documentNo.label')}
      hint={t('booking.documentNo.hint')}
      optional
    >
      <TextInput
        size="sm"
        defaultValue={holder.value}
        inputMode="numeric"
        autoComplete="off"
        maxLength={80}
        onChange={(e) => {
          holder.value = e.target.value
        }}
      />
    </Field>
  )
}
