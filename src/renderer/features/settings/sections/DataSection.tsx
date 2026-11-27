/**
 * Settings > Data: where the data is stored (open, move), "Your data" (each
 * area on its own: export, import, delete), backups (create now, export to a
 * file, import from a file, delete everything), the app version, and in
 * development / the browser preview "Load demo data". Folder actions are
 * disabled in the browser preview (there is no folder).
 */
import { useState } from 'react'
import {
  DatabaseZap,
  Download,
  FolderInput,
  FolderOpen,
  HardDriveDownload,
  Trash2,
  Upload
} from 'lucide-react'
import { summarizeData } from '@shared/dataAreas'
import type { AppData } from '@shared/types'
import { createDemoData } from '@shared/demo'
import { backupErrorCode, backupErrorPlace } from '@shared/importers'
import {
  createBackupNow,
  errorMessage,
  exportBackupFile,
  importBackupFile,
  isBrowserPreview,
  moveDataFolder,
  openDataFolder,
  replaceAllData,
  replaceAllWithBackup,
  useAppStore,
  useSystemInfo,
  useToday
} from '@renderer/data'
import { useT } from '@renderer/i18n'
import { Button, confirm, toast } from '@renderer/ui'
import { SettingsGroup, SettingsSection } from '../parts/SettingsSection'
import { hasContent } from '../logic/areaText'
import { BackupImportDialog } from './data/BackupImportDialog'
import { useDataAreaCommands } from './data/useDataAreaCommands'
import { YourDataGroup } from './data/YourDataGroup'
import blocks from '../parts/blocks.module.css'
import styles from '../parts/settings.module.css'

export function DataSection() {
  const t = useT()
  const info = useSystemInfo()
  const today = useToday()
  const preview = isBrowserPreview()
  const [pending, setPending] = useState<AppData | null>(null)
  const areas = useDataAreaCommands()
  const anyData = useAppStore((s) => hasContent('everything', summarizeData(s.data)))

  /** Runs an OS action; errors become a toast (backup file errors translated by their code). */
  const run = async (action: () => Promise<void>): Promise<void> => {
    try {
      await action()
    } catch (err) {
      const text = errorMessage(err)
      const code = backupErrorCode(text)
      const place = backupErrorPlace(text)
      toast.error(code ? t(`settings.data.backupErrors.${code}`, { place }) : text)
    }
  }

  const move = () =>
    run(async () => {
      const ok = await confirm({
        title: t('settings.data.moveConfirmTitle'),
        message: t('settings.data.moveConfirmMessage'),
        confirmLabel: t('settings.data.moveConfirm')
      })
      if (ok && (await moveDataFolder()))
        toast.success(
          t('settings.data.moved', { path: useAppStore.getState().systemInfo?.dataDir ?? '' })
        )
    })

  const loadDemo = () =>
    run(async () => {
      const ok = await confirm({
        title: t('settings.data.demoTitle'),
        message: t('settings.data.demoMessage'),
        confirmLabel: t('settings.data.demoConfirm'),
        tone: 'danger'
      })
      if (!ok) return
      replaceAllData(createDemoData(today))
      toast.success(t('settings.data.demoLoaded'))
    })

  return (
    <SettingsSection title={t('settings.sections.data')}>
      <SettingsGroup title={t('settings.data.location')} hint={t('settings.data.locationHint')}>
        <code className={blocks.path}>
          {preview ? t('settings.data.previewFolder') : info?.dataDir}
        </code>
        <div className={styles.actions}>
          <Button
            size="sm"
            icon={FolderOpen}
            disabled={preview}
            onClick={() => void run(openDataFolder)}
          >
            {t('settings.data.openFolder')}
          </Button>
          <Button size="sm" icon={FolderInput} disabled={preview} onClick={() => void move()}>
            {t('settings.data.moveFolder')}
          </Button>
        </div>
        <p className={styles.muted}>
          {preview ? t('settings.data.previewOnly') : t('settings.data.moveHint')}
        </p>
      </SettingsGroup>
      <YourDataGroup commands={areas} />
      <SettingsGroup title={t('settings.data.backups')} hint={t('settings.data.backupsHint')}>
        <div className={styles.actions}>
          <Button
            size="sm"
            icon={HardDriveDownload}
            disabled={preview}
            onClick={() =>
              void run(async () => {
                const path = await createBackupNow()
                toast.success(t('settings.data.backupDone', { path }))
              })
            }
          >
            {t('settings.data.backupNow')}
          </Button>
          <Button
            size="sm"
            icon={Download}
            onClick={() =>
              void run(async () => {
                const path = await exportBackupFile(`TimeLedger-backup-${today}.json`)
                if (path) toast.success(t('settings.data.exported', { path }))
              })
            }
          >
            {t('settings.data.exportFile')}
          </Button>
          <Button
            size="sm"
            icon={Upload}
            onClick={() =>
              void run(async () => {
                const data = await importBackupFile()
                if (data) setPending(data)
              })
            }
          >
            {t('settings.data.importFile')}
          </Button>
        </div>
        {preview && <p className={styles.muted}>{t('settings.data.backupPreviewOnly')}</p>}
        <div className={styles.inlineRow}>
          <Button
            size="sm"
            variant="danger"
            icon={Trash2}
            disabled={!anyData || areas.busy}
            onClick={() => void areas.startDelete('everything')}
          >
            {t('dataAreas.deleteAll')}
          </Button>
          <span className={styles.muted}>{t('dataAreas.deleteAllHint')}</span>
        </div>
      </SettingsGroup>
      <SettingsGroup title={t('settings.data.version')}>
        <span className={styles.mono}>{info?.appVersion}</span>
      </SettingsGroup>
      {(preview || info?.isDev) && (
        <SettingsGroup title={t('settings.data.demo')} hint={t('settings.data.demoHint')}>
          <div>
            <Button size="sm" variant="danger" icon={DatabaseZap} onClick={() => void loadDemo()}>
              {t('settings.data.demoLoad')}
            </Button>
          </div>
        </SettingsGroup>
      )}
      {pending && (
        <BackupImportDialog
          data={pending}
          onClose={() => setPending(null)}
          onConfirm={() =>
            // A backup of the folder first; when it fails nothing changes.
            void replaceAllWithBackup(pending).then(
              (backup) => {
                setPending(null)
                const made = backup ? ' ' + t('dataAreas.backup.made', { name: backup }) : ''
                toast.success(t('settings.data.imported') + made)
              },
              (err) => toast.error(t('dataAreas.backup.failed', { error: errorMessage(err) }))
            )
          }
        />
      )}
    </SettingsSection>
  )
}
