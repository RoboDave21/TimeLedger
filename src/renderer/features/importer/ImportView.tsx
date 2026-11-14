/**
 * The Import screen: clock times pasted from GFOS (used every week, the
 * default), the old Excel workbook (used once) and the check of the monthly
 * SAP time statement. Each source previews what would be written before
 * anything changes. Docs: docs/features/gfos-import.md,
 * docs/features/legacy-import.md, docs/features/sap-statement-check.md.
 */
import { goTo } from '@renderer/app/navStore'
import { useT } from '@renderer/i18n'
import { Button, Tabs } from '@renderer/ui'
import { ExcelFlow } from './excel/ExcelFlow'
import { GfosFlow } from './gfos/GfosFlow'
import { AppliedBanner } from './parts/AppliedBanner'
import { SapFlow } from './sap/SapFlow'
import { setSource, useImportUi, type ImportSource } from './state/importUi'
import styles from './ImportView.module.css'

const SOURCES: ImportSource[] = ['gfos', 'excel', 'sap']

export function ImportView() {
  const t = useT()
  const source = useImportUi((s) => s.source)
  return (
    <div className={styles.view}>
      <Tabs
        idPrefix="import"
        aria-label={t('importer.sourcesLabel')}
        value={source}
        onChange={setSource}
        tabs={SOURCES.map((id) => ({ id, label: t(`importer.sources.${id}`) }))}
      />
      <div
        id={`import-panel-${source}`}
        role="tabpanel"
        aria-labelledby={`import-tab-${source}`}
        className={styles.panel}
      >
        <AppliedBanner source={source} />
        {source === 'gfos' ? <GfosFlow /> : source === 'excel' ? <ExcelFlow /> : <SapFlow />}
      </div>
      <p className={styles.backupHint}>
        {t('importer.backupHint')}
        <Button variant="ghost" size="sm" onClick={() => goTo('settings', { section: 'data' })}>
          {t('importer.backupLink')}
        </Button>
      </p>
    </div>
  )
}
