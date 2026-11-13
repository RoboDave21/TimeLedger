/** Small popover to edit the note of one project row on one day (Enter saves). */
import { useState } from 'react'
import type { IsoDate } from '@shared/types'
import { setAllocationNote } from '@renderer/data'
import { useT } from '@renderer/i18n'
import { Button, Popover, TextArea } from '@renderer/ui'
import styles from './CellNotePopover.module.css'

export interface CellNotePopoverProps {
  anchor: HTMLElement | null
  date: IsoDate
  projectId: string
  note: string
  onClose: () => void
}

export function CellNotePopover({ anchor, date, projectId, note, onClose }: CellNotePopoverProps) {
  const [text, setText] = useState(note)
  const t = useT()
  const save = (value: string): void => {
    setAllocationNote(date, projectId, value)
    onClose()
  }
  return (
    <Popover
      open
      anchor={anchor}
      onClose={onClose}
      placement="bottom-end"
      aria-label={t('day.note.title')}
    >
      <div className={styles.body}>
        <TextArea
          rows={3}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              save(text)
            }
          }}
          placeholder={t('timesheet.cell.notePlaceholder')}
          aria-label={t('timesheet.cell.notePlaceholder')}
          data-autofocus
        />
        <div className={styles.actions}>
          {note && (
            <Button size="sm" variant="ghost" onClick={() => save('')}>
              {t('common.remove')}
            </Button>
          )}
          <Button size="sm" variant="primary" onClick={() => save(text)}>
            {t('common.save')}
          </Button>
        </div>
      </div>
    </Popover>
  )
}
