/**
 * Entry of the SAP bookings import: what it does, the file format, "Choose
 * files..." (several at once, or dropped onto the card) and a text field to
 * paste the list instead.
 */
import { useState } from 'react'
import { ReceiptText } from 'lucide-react'
import { useT } from '@renderer/i18n'
import { FILE_DROP_RULES } from '@shared/importers'
import { Banner, Button, FileDropZone, TextArea } from '@renderer/ui'
import { useSapBookingsUi } from '../state/sapBookingsUi'
import { useSapBookingsCommands } from '../useSapBookingsCommands'
import excel from '../excel/Excel.module.css'
import styles from './SapBookings.module.css'
import { EntryCard } from '../parts/EntryCard'
import entry from '../parts/EntryCard.module.css'

export function SapBookingsEntry() {
  const t = useT()
  const state = useSapBookingsUi((s) => s.state)
  const commands = useSapBookingsCommands()
  const [pasteOpen, setPasteOpen] = useState(false)
  const [text, setText] = useState('')
  const reading = state.status === 'reading'

  return (
    <div className={excel.flow}>
      <FileDropZone
        {...FILE_DROP_RULES.textFiles}
        disabled={reading}
        onFiles={(files) => void commands.pickFiles(files)}
      >
        <EntryCard icon={ReceiptText} titleId="sap-bookings-title" title={t('sapBookings.title')}>
          <p className={entry.text}>{t('sapBookings.intro')}</p>
          <p className={entry.note}>{t('sapBookings.format')}</p>
          <div className={entry.actions}>
            <Button variant="primary" loading={reading} onClick={() => void commands.pickFiles()}>
              {reading ? t('sapBookings.reading') : t('sapBookings.choose')}
            </Button>
            <Button
              variant="ghost"
              aria-expanded={pasteOpen}
              onClick={() => setPasteOpen(!pasteOpen)}
            >
              {pasteOpen ? t('sapBookings.hidePaste') : t('sapBookings.pasteInstead')}
            </Button>
          </div>
          {pasteOpen && (
            <>
              <TextArea
                className={styles.textField}
                aria-label={t('sapBookings.pasteLabel')}
                placeholder={t('sapBookings.pastePlaceholder')}
                rows={8}
                value={text}
                onChange={(e) => setText(e.target.value)}
                spellCheck={false}
                data-autofocus
              />
              <div>
                <Button
                  variant="secondary"
                  disabled={text.trim() === ''}
                  onClick={() => commands.readText(text)}
                >
                  {t('sapBookings.showPreview')}
                </Button>
              </div>
            </>
          )}
        </EntryCard>
      </FileDropZone>
      {state.status === 'error' && <Banner tone="danger">{state.message}</Banner>}
    </div>
  )
}
