/** Confirmation before a backup file replaces all data: shows what the file contains. */
import type { AppData } from '@shared/types'
import { useFormat, useT } from '@renderer/i18n'
import { Button, Modal } from '@renderer/ui'
import { summarizeBackup } from '../../logic/backupSummary'
import blocks from '../../parts/blocks.module.css'

export interface BackupImportDialogProps {
  data: AppData
  onClose: () => void
  onConfirm: () => void
}

export function BackupImportDialog({ data, onClose, onConfirm }: BackupImportDialogProps) {
  const t = useT()
  const fmt = useFormat()
  const s = summarizeBackup(data)
  const none = t('settings.data.nothing')
  const rows: [string, string][] = [
    [t('settings.data.importName'), s.name || none],
    [
      t('settings.data.importProjects'),
      t('settings.data.importProjectsValue', { count: s.projects, archived: s.archivedProjects })
    ],
    [t('settings.data.importDays'), String(s.days)],
    [
      t('settings.data.importPeriod'),
      s.firstDate && s.lastDate
        ? `${fmt.dayMonthYear(s.firstDate)} – ${fmt.dayMonthYear(s.lastDate)}`
        : none
    ],
    [t('settings.data.importBookings'), String(s.bookings)]
  ]
  return (
    <Modal
      open
      size="sm"
      onClose={onClose}
      title={t('settings.data.importTitle')}
      description={t('settings.data.importIntro')}
      footer={
        <>
          <Button onClick={onClose} data-autofocus="">
            {t('common.cancel')}
          </Button>
          <Button variant="danger" onClick={onConfirm}>
            {t('settings.data.importConfirm')}
          </Button>
        </>
      }
    >
      <dl className={blocks.facts}>
        {rows.map(([label, value]) => (
          <div key={label} className={blocks.fact}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </Modal>
  )
}
