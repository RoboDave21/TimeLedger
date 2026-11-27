/**
 * Preview before an area file is applied: where it comes from, what it holds,
 * what happens here (new / changed / unchanged, projects carried along), and
 * the tick "Delete everything in this area first" that turns adding into
 * replacing. The counts follow the tick. A file project on a receiver several
 * projects here share is chosen by the user (`AreaProjectChoices`); the
 * import waits for every choice.
 */
import { useMemo, useState } from 'react'
import {
  planAreaImport,
  summarizeAreaFile,
  type AreaFile,
  type ProjectChoices
} from '@shared/dataAreas'
import { isBrowserPreview, useAppStore } from '@renderer/data'
import { useFormat, useT } from '@renderer/i18n'
import { Button, Checkbox, Modal } from '@renderer/ui'
import { fileContentText, previewNotes, previewRows } from '../../logic/areaText'
import { AreaProjectChoices } from './AreaProjectChoices'
import blocks from '../../parts/blocks.module.css'
import styles from './DataAreas.module.css'

export interface AreaImportDialogProps {
  file: AreaFile
  onClose: () => void
  onConfirm: (replace: boolean, choices: ProjectChoices) => void
}

/** "2026-11-26T10:00:00.000Z" -> the local calendar date. */
function localDate(iso: string): string | null {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return null
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function AreaImportDialog({ file, onClose, onConfirm }: AreaImportDialogProps) {
  const t = useT()
  const fmt = useFormat()
  const lang = fmt.language
  const data = useAppStore((s) => s.data)
  const [replace, setReplace] = useState(false)
  const [choices, setChoices] = useState<ProjectChoices>({})
  const preview = useMemo(
    () => planAreaImport(data, file, replace, choices).preview,
    [data, file, replace, choices]
  )
  const unchosen = preview.ambiguous.some((a) => a.choice === undefined)
  const fileSummary = useMemo(() => summarizeAreaFile(file), [file])
  const date = localDate(file.exportedAt)
  const facts: [string, string][] = [
    [
      t('dataAreas.importDialog.from'),
      file.appVersion && date
        ? t('dataAreas.importDialog.fromValue', {
            version: file.appVersion,
            date: fmt.dayMonthYear(date)
          })
        : t('dataAreas.importDialog.fromUnknown')
    ],
    [t('dataAreas.importDialog.contains'), fileContentText(lang, file.area, fileSummary)],
    ...previewRows(lang, preview)
  ]
  const notes = previewNotes(lang, preview)
  return (
    <Modal
      open
      size="md"
      onClose={onClose}
      title={t(`dataAreas.importDialog.title.${file.area}`)}
      footer={
        <>
          <Button onClick={onClose} data-autofocus="">
            {t('common.cancel')}
          </Button>
          <Button
            variant={replace ? 'danger' : 'primary'}
            disabled={unchosen}
            onClick={() => onConfirm(replace, choices)}
          >
            {replace
              ? t('dataAreas.importDialog.confirmReplace')
              : t('dataAreas.importDialog.confirm')}
          </Button>
        </>
      }
    >
      <div className={styles.body}>
        <dl className={blocks.facts}>
          {facts.map(([label, value]) => (
            <div key={label} className={blocks.fact}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        {notes.map((note) => (
          <p key={note}>{note}</p>
        ))}
        <AreaProjectChoices
          ambiguous={preview.ambiguous}
          onChoose={(c) => setChoices((before) => ({ ...before, ...c }))}
        />
        <Checkbox
          checked={replace}
          onChange={setReplace}
          label={t('dataAreas.importDialog.replace')}
        />
        <p className={styles.note}>
          {replace
            ? t(
                file.area === 'projects'
                  ? 'dataAreas.importDialog.replaceHintProjects'
                  : 'dataAreas.importDialog.replaceHint'
              ) +
              ' ' +
              t(isBrowserPreview() ? 'dataAreas.backup.previewBefore' : 'dataAreas.backup.before')
            : t('dataAreas.importDialog.addMode')}{' '}
          {t('dataAreas.undoHint')}
        </p>
      </div>
    </Modal>
  )
}
