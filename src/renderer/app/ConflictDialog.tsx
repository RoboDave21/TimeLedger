/**
 * Files changed on disk after TimeLedger read them (docs/features/data-storage.md
 * "Changed on disk"): probably TimeLedger on the other PC, synced by OneDrive.
 * Nothing was overwritten and nothing is saved until the user decides: reload
 * from disk, keep my version (overwrite), or decide later (the save indicator
 * keeps saying "Changed elsewhere"; its Retry asks again).
 */
import { useState } from 'react'
import { readStorageError } from '@shared/saving'
import { errorMessage, keepMyVersion, reloadFromDisk, useAppStore } from '@renderer/data'
import { useT } from '@renderer/i18n'
import { Button, Modal, toast } from '@renderer/ui'
import styles from './AppShell.module.css'

export function ConflictDialog() {
  const t = useT()
  const saveState = useAppStore((s) => s.saveState)
  const problem = useAppStore((s) => s.saveProblem)
  // "Decide later" hides the question for this conflict; a new one (Retry) asks again.
  const [dismissed, setDismissed] = useState<string | undefined>(undefined)
  const [busy, setBusy] = useState(false)
  if (saveState !== 'conflict' || !problem || dismissed === problem) return null
  const params = readStorageError(problem)?.params ?? {}

  const reload = async () => {
    setBusy(true)
    try {
      await reloadFromDisk()
    } catch (err) {
      toast.error(t('saving.conflict.reloadFailed', { error: errorMessage(err) }))
    } finally {
      setBusy(false)
    }
  }
  const keep = async () => {
    setBusy(true)
    await keepMyVersion()
    setBusy(false)
  }

  return (
    <Modal
      open
      size="md"
      onClose={() => setDismissed(problem)}
      title={t('saving.conflict.title')}
      footer={
        <>
          <Button onClick={() => setDismissed(problem)} disabled={busy}>
            {t('saving.conflict.later')}
          </Button>
          <Button onClick={() => void keep()} disabled={busy}>
            {t('saving.conflict.keepMine')}
          </Button>
          <Button variant="primary" onClick={() => void reload()} disabled={busy}>
            {t('saving.conflict.reload')}
          </Button>
        </>
      }
    >
      <div className={styles.dialogText}>
        <p>{t('saving.conflict.text', { files: params.files ?? '' })}</p>
        {params.copies && <p>{t('saving.conflict.copies', { copies: params.copies })}</p>}
        <p>
          <strong>{t('saving.conflict.reload')}:</strong> {t('saving.conflict.reloadHint')}
        </p>
        <p>
          <strong>{t('saving.conflict.keepMine')}:</strong> {t('saving.conflict.keepMineHint')}
        </p>
      </div>
    </Modal>
  )
}
