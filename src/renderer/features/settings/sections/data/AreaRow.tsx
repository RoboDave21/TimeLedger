/** One row of "Your data": the area's name, what it holds, how much, and Export / Import / Delete. */
import { Download, Trash2, Upload } from 'lucide-react'
import type { AreaKind } from '@shared/dataAreas'
import { useT } from '@renderer/i18n'
import { Button } from '@renderer/ui'
import styles from './DataAreas.module.css'

export interface AreaRowProps {
  area: AreaKind
  count: string
  hasContent: boolean
  busy: boolean
  onExport: () => void
  onImport: () => void
  onDelete: () => void
}

export function AreaRow({
  area,
  count,
  hasContent,
  busy,
  onExport,
  onImport,
  onDelete
}: AreaRowProps) {
  const t = useT()
  return (
    <div className={styles.row}>
      <div className={styles.rowText}>
        <div className={styles.rowHead}>
          <span className={styles.name}>{t(`dataAreas.areas.${area}.name`)}</span>
          <span className={styles.count}>{count}</span>
        </div>
        <span className={styles.what}>{t(`dataAreas.areas.${area}.what`)}</span>
      </div>
      <div className={styles.buttons}>
        <Button size="sm" icon={Download} disabled={!hasContent || busy} onClick={onExport}>
          {t('dataAreas.export')}
        </Button>
        <Button size="sm" icon={Upload} disabled={busy} onClick={onImport}>
          {t('dataAreas.import')}
        </Button>
        <Button size="sm" icon={Trash2} disabled={!hasContent || busy} onClick={onDelete}>
          {t('dataAreas.delete')}
        </Button>
      </div>
    </div>
  )
}
