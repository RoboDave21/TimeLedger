/**
 * Entry of the project list import: what it does, the line format, "Choose
 * files..." (several at once, or dropped onto the card) and a text field to
 * paste the list instead.
 */
import { useState } from 'react'
import { FileText } from 'lucide-react'
import { useT } from '@renderer/i18n'
import { FILE_DROP_RULES } from '@shared/importers'
import { Banner, Button, FileDropZone, TextArea } from '@renderer/ui'
import { useProjectListUi } from '../state/projectListUi'
import { useProjectListCommands } from '../useProjectListCommands'
import excel from '../excel/Excel.module.css'
import styles from './ProjectList.module.css'

export function ProjectListEntry() {
  const t = useT()
  const list = useProjectListUi((s) => s.list)
  const commands = useProjectListCommands()
  const [pasteOpen, setPasteOpen] = useState(false)
  const [text, setText] = useState('')
  const reading = list.status === 'reading'

  return (
    <div className={excel.flow}>
      <FileDropZone
        {...FILE_DROP_RULES.textFiles}
        disabled={reading}
        onFiles={(files) => void commands.pickFiles(files)}
      >
        <section className={excel.entry} aria-labelledby="project-list-title">
          <FileText className={excel.entryIcon} aria-hidden />
          <div className={excel.entryBody}>
            <h2 id="project-list-title" className={excel.entryTitle}>
              {t('projectList.title')}
            </h2>
            <p className={excel.entryText}>{t('projectList.intro')}</p>
            <p className={styles.format}>{t('projectList.format')}</p>
            <div className={styles.entryActions}>
              <Button variant="primary" loading={reading} onClick={() => void commands.pickFiles()}>
                {reading ? t('projectList.reading') : t('projectList.choose')}
              </Button>
              <Button
                variant="ghost"
                aria-expanded={pasteOpen}
                onClick={() => setPasteOpen(!pasteOpen)}
              >
                {pasteOpen ? t('projectList.hidePaste') : t('projectList.pasteInstead')}
              </Button>
            </div>
            {pasteOpen && (
              <>
                <TextArea
                  className={styles.textField}
                  aria-label={t('projectList.pasteLabel')}
                  placeholder={t('projectList.pastePlaceholder')}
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
                    {t('projectList.showPreview')}
                  </Button>
                </div>
              </>
            )}
          </div>
        </section>
      </FileDropZone>
      {list.status === 'error' && <Banner tone="danger">{list.message}</Banner>}
    </div>
  )
}
