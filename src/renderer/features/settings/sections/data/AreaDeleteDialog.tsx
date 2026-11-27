/**
 * The question before deleting an area or everything: that a backup is made
 * first (only after "Delete"), exactly what goes, what stays, Ctrl+Z. "Delete everything" also
 * wants the word typed before its button works.
 */
import { useState } from 'react'
import type { DataSummary, DeleteScope } from '@shared/dataAreas'
import { isBrowserPreview } from '@renderer/data'
import { useFormat, useT } from '@renderer/i18n'
import { Button, Modal, TextInput } from '@renderer/ui'
import { deleteSentence } from '../../logic/areaText'
import styles from './DataAreas.module.css'

export interface AreaDeleteDialogProps {
  scope: DeleteScope
  summary: DataSummary
  onClose: () => void
  onConfirm: () => void
}

export function AreaDeleteDialog({
  scope,
  summary,
  onClose,
  onConfirm
}: AreaDeleteDialogProps) {
  const t = useT()
  const { language } = useFormat()
  const [typed, setTyped] = useState('')
  const word = t('dataAreas.deleteDialog.word')
  const needsWord = scope === 'everything'
  const ready = !needsWord || typed.trim().toLocaleUpperCase(language) === word
  return (
    <Modal
      open
      size="md"
      onClose={onClose}
      title={t(`dataAreas.deleteDialog.title.${scope}`)}
      footer={
        <>
          <Button onClick={onClose} data-autofocus={needsWord ? undefined : ''}>
            {t('common.cancel')}
          </Button>
          <Button variant="danger" disabled={!ready} onClick={onConfirm}>
            {t('dataAreas.deleteDialog.confirm')}
          </Button>
        </>
      }
    >
      <div className={styles.body}>
        <p className={styles.backup}>
          {t(isBrowserPreview() ? 'dataAreas.backup.previewBefore' : 'dataAreas.backup.before')}
        </p>
        <p className={styles.goes}>{deleteSentence(language, scope, summary)}</p>
        <p>{t(`dataAreas.deleteDialog.stays.${scope}`)}</p>
        <p className={styles.note}>{t('dataAreas.undoHint')}</p>
        {needsWord && (
          <label className={styles.typeWord}>
            <span>{t('dataAreas.deleteDialog.typeWord', { word })}</span>
            <TextInput
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              data-autofocus=""
              autoComplete="off"
              spellCheck={false}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && ready) onConfirm()
              }}
            />
          </label>
        )}
      </div>
    </Modal>
  )
}
