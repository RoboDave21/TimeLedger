/**
 * Entry of the SAP check: what it does, the privacy promise, "Choose text
 * file..." (in the browser preview "Load example"), a text field to paste
 * the statement instead, and the card takes a dropped .txt file. The pasted text stays in this component only
 * and is gone once checked. Several files dropped here point to Import > SAP
 * time statements ("To Import" takes them along).
 */
import { useState } from 'react'
import { FileSearch } from 'lucide-react'
import { isBrowserPreview } from '@renderer/data'
import { useT } from '@renderer/i18n'
import { FILE_DROP_RULES } from '@shared/importers'
import { Banner, Button, FileDropZone, TextArea } from '@renderer/ui'
import { useImportUi } from '../state/importUi'
import { useSapCommands } from '../useSapCommands'
import { ManyStatementsHint } from './ManyStatementsHint'
import styles from './Sap.module.css'

export function SapEntry() {
  const t = useT()
  const sap = useImportUi((s) => s.sap)
  const commands = useSapCommands()
  const [pasteOpen, setPasteOpen] = useState(false)
  const [text, setText] = useState('')
  const reading = sap.status === 'reading'
  const preview = isBrowserPreview()

  return (
    <div className={styles.flow}>
      <FileDropZone
        {...FILE_DROP_RULES.sapStatement}
        disabled={reading}
        onFiles={(files) => void commands.pickFile(files[0])}
        tooManyExtra={(files) => <ManyStatementsHint files={files} />}
      >
        <section className={styles.entry} aria-labelledby="sap-entry-title">
          <FileSearch className={styles.entryIcon} aria-hidden />
          <div className={styles.entryBody}>
            <h2 id="sap-entry-title" className={styles.entryTitle}>
              {t('sapCheck.title')}
            </h2>
            <p className={styles.entryText}>{t('sapCheck.intro')}</p>
            <p className={styles.privacy}>{t('sapCheck.privacy')}</p>
            <div className={styles.entryActions}>
              <Button variant="primary" loading={reading} onClick={() => void commands.pickFile()}>
                {reading
                  ? t('sapCheck.reading')
                  : preview
                    ? t('sapCheck.loadExample')
                    : t('sapCheck.choose')}
              </Button>
              <Button
                variant="ghost"
                aria-expanded={pasteOpen}
                onClick={() => setPasteOpen(!pasteOpen)}
              >
                {pasteOpen ? t('sapCheck.hidePaste') : t('sapCheck.pasteInstead')}
              </Button>
              {preview && <span className={styles.hint}>{t('sapCheck.exampleHint')}</span>}
            </div>
            {pasteOpen && (
              <>
                <TextArea
                  className={styles.textField}
                  aria-label={t('sapCheck.pasteLabel')}
                  placeholder={t('sapCheck.pastePlaceholder')}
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
                    onClick={() => commands.checkText(text)}
                  >
                    {t('sapCheck.check')}
                  </Button>
                </div>
              </>
            )}
          </div>
        </section>
      </FileDropZone>
      {sap.status === 'error' && <Banner tone="danger">{sap.message}</Banner>}
    </div>
  )
}
