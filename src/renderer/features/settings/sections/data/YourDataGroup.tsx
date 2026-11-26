/**
 * Settings › Data › "Your data": one row per area (projects, times, SAP
 * bookings) with its counts and Export / Import / Delete, and the dialogs of
 * these flows - also the one of "Delete everything", whose button sits with
 * the backups (the section passes the same `commands`).
 */
import { useMemo } from 'react'
import { AREA_KINDS, summarizeData } from '@shared/dataAreas'
import { useAppStore } from '@renderer/data'
import { useFormat, useT } from '@renderer/i18n'
import { areaCountLine, hasContent } from '../../logic/areaText'
import { SettingsGroup } from '../../parts/SettingsSection'
import { AreaDeleteDialog } from './AreaDeleteDialog'
import { AreaImportDialog } from './AreaImportDialog'
import { AreaRow } from './AreaRow'
import type { useDataAreaCommands } from './useDataAreaCommands'
import styles from './DataAreas.module.css'

export interface YourDataGroupProps {
  commands: ReturnType<typeof useDataAreaCommands>
}

export function YourDataGroup({ commands: c }: YourDataGroupProps) {
  const t = useT()
  const { language } = useFormat()
  const data = useAppStore((s) => s.data)
  const summary = useMemo(() => summarizeData(data), [data])
  return (
    <SettingsGroup title={t('dataAreas.title')} hint={t('dataAreas.hint')}>
      <div className={styles.rows}>
        {AREA_KINDS.map((area) => (
          <AreaRow
            key={area}
            area={area}
            count={areaCountLine(language, area, summary)}
            hasContent={hasContent(area, summary)}
            busy={c.busy}
            onExport={() => void c.exportArea(area)}
            onImport={() => void c.startImport(area)}
            onDelete={() => void c.startDelete(area)}
          />
        ))}
      </div>
      {c.importing && (
        <AreaImportDialog
          file={c.importing}
          onClose={c.cancelImport}
          onConfirm={(replace) => void c.confirmImport(replace)}
        />
      )}
      {c.deleting && (
        <AreaDeleteDialog
          scope={c.deleting.scope}
          backup={c.deleting.backup}
          summary={summary}
          onClose={c.cancelDelete}
          onConfirm={c.confirmDelete}
        />
      )}
    </SettingsGroup>
  )
}
