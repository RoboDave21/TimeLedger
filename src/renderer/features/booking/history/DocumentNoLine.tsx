/**
 * The SAP document number (Belegnummer) of a past booking, in its expanded
 * history entry: the number with a copy button and "Edit", or "Add document
 * number" when there is none. Editing is a small field in place: Enter or
 * leaving the field saves (one undo step), Escape cancels; an empty field
 * removes the number.
 */
import { useState } from 'react'
import { ClipboardCopy, Pencil, Plus } from 'lucide-react'
import type { BookingRecord } from '@shared/types'
import { setBookingDocumentNo, writeClipboardText } from '@renderer/data'
import { useT } from '@renderer/i18n'
import { Button, IconButton, TextInput, toast } from '@renderer/ui'
import styles from './BookingHistory.module.css'

export function DocumentNoLine({ record }: { record: BookingRecord }) {
  const t = useT()
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState(record.documentNo ?? '')
  const number = record.documentNo

  const save = (): void => {
    setEditing(false)
    setBookingDocumentNo(record.id, text)
  }
  const copy = async (): Promise<void> => {
    if (!number) return
    try {
      await writeClipboardText(number)
      toast.success(t('booking.documentNo.copied', { number }))
    } catch {
      toast.error(t('booking.actions.copyFailed'))
    }
  }

  if (editing)
    return (
      <div className={styles.documentNo}>
        <span className={styles.muted}>{t('booking.documentNo.label')}</span>
        <TextInput
          size="sm"
          className={styles.documentNoInput}
          value={text}
          autoFocus
          maxLength={80}
          aria-label={t('booking.documentNo.label')}
          onChange={(e) => setText(e.target.value)}
          onBlur={save}
          onKeyDown={(e) => {
            if (e.key === 'Enter') save()
            if (e.key === 'Escape') {
              e.stopPropagation()
              setText(record.documentNo ?? '')
              setEditing(false)
            }
          }}
        />
      </div>
    )

  const edit = (): void => {
    setText(record.documentNo ?? '')
    setEditing(true)
  }
  if (!number)
    return (
      <div className={styles.documentNo}>
        <Button size="sm" variant="ghost" icon={Plus} onClick={edit}>
          {t('booking.documentNo.add')}
        </Button>
      </div>
    )
  return (
    <div className={styles.documentNo}>
      <span className={styles.muted}>{t('booking.documentNo.label')}</span>
      <span className={styles.documentNoValue}>{number}</span>
      <IconButton
        size="sm"
        icon={ClipboardCopy}
        label={t('booking.documentNo.copy')}
        onClick={() => void copy()}
      />
      <IconButton size="sm" icon={Pencil} label={t('booking.documentNo.edit')} onClick={edit} />
    </div>
  )
}
