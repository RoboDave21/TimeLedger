/**
 * The old-workbook flow: a short explanation and "Choose Excel file..." (or
 * drop the workbook onto the card),
 * a busy state while the main process reads it, a clear error, then the
 * preview with its options and one Import button.
 */
import { FileSpreadsheet } from 'lucide-react'
import { useT } from '@renderer/i18n'
import { FILE_DROP_RULES } from '@shared/importers'
import { Banner, Button, FileDropZone } from '@renderer/ui'
import { useImportUi } from '../state/importUi'
import { useImportCommands } from '../useImportCommands'
import { ExcelPreview } from './ExcelPreview'
import styles from './Excel.module.css'
import { EntryCard } from '../parts/EntryCard'
import entry from '../parts/EntryCard.module.css'

export function ExcelFlow() {
  const t = useT()
  const excel = useImportUi((s) => s.excel)
  const commands = useImportCommands()
  if (excel.status === 'ready')
    return <ExcelPreview result={excel.result} options={excel.options} />
  const reading = excel.status === 'reading'
  return (
    <div className={styles.flow}>
      <FileDropZone
        {...FILE_DROP_RULES.legacyExcel}
        disabled={reading}
        onFiles={(files) => void commands.pickExcel(files[0])}
      >
        <EntryCard
          icon={FileSpreadsheet}
          titleId="excel-entry-title"
          title={t('importer.excel.title')}
        >
          <p className={entry.text}>{t('importer.excel.intro')}</p>
          <div className={entry.actions}>
            <Button variant="primary" loading={reading} onClick={() => void commands.pickExcel()}>
              {reading ? t('importer.excel.reading') : t('importer.excel.choose')}
            </Button>
          </div>
        </EntryCard>
      </FileDropZone>
      {excel.status === 'error' && <Banner tone="danger">{excel.message}</Banner>}
    </div>
  )
}
