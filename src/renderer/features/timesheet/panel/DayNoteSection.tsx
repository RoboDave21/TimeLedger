/** "Note" in the day panel: the free comment of the day, saved when the field is left. */
import { useState } from 'react'
import type { IsoDate } from '@shared/types'
import { setDayNote } from '@renderer/data'
import { useT } from '@renderer/i18n'
import { TextArea } from '@renderer/ui'
import styles from './DayPanel.module.css'

export interface DayNoteSectionProps {
  date: IsoDate
  note: string
}

export function DayNoteSection({ date, note }: DayNoteSectionProps) {
  const [text, setText] = useState(note)
  const t = useT()
  // Follow outside changes (undo, Clear day) while the user is not typing.
  const [shown, setShown] = useState(note)
  if (note !== shown) {
    setShown(note)
    setText(note)
  }
  return (
    <section className={styles.section}>
      <h4 className={styles.sectionTitle}>{t('day.note.title')}</h4>
      <TextArea
        rows={3}
        value={text}
        placeholder={t('day.note.placeholder')}
        aria-label={t('day.note.label')}
        onChange={(e) => setText(e.target.value)}
        onBlur={() => {
          if (text.trim() !== note) setDayNote(date, text)
        }}
      />
    </section>
  )
}
