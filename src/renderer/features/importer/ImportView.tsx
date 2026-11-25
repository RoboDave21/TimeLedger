/**
 * The Import screen: everything that fills the ledger. Clock times pasted
 * from GFOS (used every week, the default), old years from many SAP time
 * statements (GFOS only reaches back 12 months), the hours booked in SAP (month or
 * week totals spread over the weeks), the project list (offer and execution
 * projects from text files) and the old Excel workbook (used once).
 * Each source previews what would be written before anything changes. The
 * check of the SAP time statement has its own screen (CheckView).
 * Docs: docs/features/gfos-import.md, docs/features/sap-old-years-import.md,
 * docs/features/sap-bookings-import.md,
 * docs/features/project-list-import.md,
 * docs/features/legacy-import.md.
 */
import { useEffect } from 'react'
import { goTo, useNav, useNavSnapshot } from '@renderer/app/navStore'
import { useT } from '@renderer/i18n'
import { Button, Tabs } from '@renderer/ui'
import { ExcelFlow } from './excel/ExcelFlow'
import { GfosFlow } from './gfos/GfosFlow'
import { AppliedBanner } from './parts/AppliedBanner'
import { ProjectListFlow } from './projectList/ProjectListFlow'
import { SapBookingsFlow } from './sapBookings/SapBookingsFlow'
import { SapImportFlow } from './sapImport/SapImportFlow'
import { setSource, useImportUi, type ImportSource } from './state/importUi'
import styles from './ImportView.module.css'

const SOURCES: ImportSource[] = ['gfos', 'sapStatements', 'sapBookings', 'projectList', 'excel']

function isSource(value: string | undefined): value is ImportSource {
  return (SOURCES as readonly string[]).includes(value ?? '')
}

export function ImportView() {
  const t = useT()
  const source = useImportUi((s) => s.source)
  const params = useNav((s) => s.params)

  // Back / Forward return to the tab the screen showed when it was left.
  useNavSnapshot('import', () => ({ section: useImportUi.getState().source }))

  // A link from another screen ("Import a project list") opens a given tab.
  useEffect(() => {
    if (isSource(params.section)) setSource(params.section)
  }, [params])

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
        {source === 'gfos' ? (
          <GfosFlow />
        ) : source === 'sapStatements' ? (
          <SapImportFlow />
        ) : source === 'sapBookings' ? (
          <SapBookingsFlow />
        ) : source === 'projectList' ? (
          <ProjectListFlow />
        ) : (
          <ExcelFlow />
        )}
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
