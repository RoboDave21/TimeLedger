/** "Note" in the day panel: the free comment of the day, saved when the field is left. */
import { useState } from 'react'
import type { IsoDate } from '@shared/types'
import { setDayNote } from '@renderer/data'
import { TextArea } from '@renderer/ui'
import styles from './DayPanel.module.css'

export interface DayNoteSectionProps {
  date: IsoDate
  note: string
}

export function DayNoteSection({ date, note }: DayNoteSectionProps) {
  const [text, setText] = useState(note)
  // Follow outside changes (undo, Clear day) while the user is not typing.
  const [shown, setShown] = useState(note)
  if (note !== shown) {
    setShown(note)
    setText(note)
  }
  return (
    <section className={styles.section}>
      <h4 className={styles.sectionTitle}>Note</h4>
      <TextArea
        rows={3}
        value={text}
        placeholder="Comment for this day"
        aria-label="Note for this day"
        onChange={(e) => setText(e.target.value)}
        onBlur={() => {
          if (text.trim() !== note) setDayNote(date, text)
        }}
      />
    </section>
  )
}
