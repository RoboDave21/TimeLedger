/**
 * Entry of Import > SAP time statements: what it does, "Choose files..."
 * (several .txt), "Choose a whole folder..." (its .txt files, not
 * subfolders), the card takes many dropped files, and a quiet line pointing
 * to Check for last month's statement. In the browser preview both buttons
 * load fictitious statements of old years.
 */
import { Files } from 'lucide-react'
import { FILE_DROP_RULES } from '@shared/importers'
import { goTo } from '@renderer/app/navStore'
import { isBrowserPreview } from '@renderer/data'
import { useT } from '@renderer/i18n'
import { Banner, Button, FileDropZone } from '@renderer/ui'
import { useSapImportUi } from '../state/sapImportUi'
import { useSapImportCommands } from '../useSapImportCommands'
import excel from '../excel/Excel.module.css'
import styles from './SapImport.module.css'

export function SapImportEntry() {
  const t = useT()
  const state = useSapImportUi((s) => s.state)
  const commands = useSapImportCommands()
  const reading = state.status === 'reading'

  return (
    <div className={excel.flow}>
      <FileDropZone
        {...FILE_DROP_RULES.sapStatements}
        disabled={reading}
        onFiles={(files) => void commands.pickFiles(files)}
      >
        <section className={excel.entry} aria-labelledby="sap-import-title">
          <Files className={excel.entryIcon} aria-hidden />
          <div className={excel.entryBody}>
            <h2 id="sap-import-title" className={excel.entryTitle}>
              {t('sapImport.title')}
            </h2>
            <p className={excel.entryText}>{t('sapImport.intro')}</p>
            <div className={styles.actions}>
              <Button variant="primary" loading={reading} onClick={() => void commands.pickFiles()}>
                {reading ? t('sapImport.reading') : t('sapImport.chooseFiles')}
              </Button>
              <Button
                variant="secondary"
                disabled={reading}
                onClick={() => void commands.pickFolder()}
              >
                {t('sapImport.chooseFolder')}
              </Button>
            </div>
            <p className={styles.quiet}>{t('sapImport.dropHint')}</p>
            {isBrowserPreview() && <p className={styles.quiet}>{t('sapImport.exampleHint')}</p>}
          </div>
        </section>
      </FileDropZone>
      {state.status === 'error' && <Banner tone="danger">{state.message}</Banner>}
      <p className={styles.checkLine}>
        {t('sapImport.checkHint')}
        <Button variant="ghost" size="sm" onClick={() => goTo('check')}>
          {t('sapImport.openCheck')}
        </Button>
      </p>
    </div>
  )
}
