/**
 * The flows of "Your data": export an area, pick a file and preview it,
 * apply it (a backup first when it replaces), and delete an area or
 * everything (the question first; the backup only after "Delete", then the
 * delete). Wrong files and failed backups become a toast; nothing changes then.
 */
import { useState } from 'react'
import {
  areaFileName,
  parseAreaFile,
  type AreaFile,
  type AreaKind,
  type DeleteScope,
  type ProjectChoices
} from '@shared/dataAreas'
import {
  backupBeforeChange,
  deleteDataArea,
  errorMessage,
  exportDataArea,
  importDataArea,
  pickDataAreaFile,
  undo,
  useToday
} from '@renderer/data'
import { useFormat, useT } from '@renderer/i18n'
import { toast } from '@renderer/ui'
import { changesAnything, importedText } from '../../logic/areaText'

export interface PendingDelete {
  scope: DeleteScope
}

export function useDataAreaCommands() {
  const t = useT()
  const { language } = useFormat()
  const today = useToday()
  const [busy, setBusy] = useState(false)
  const [importing, setImporting] = useState<AreaFile | null>(null)
  const [deleting, setDeleting] = useState<PendingDelete | null>(null)
  const undoAction = { label: t('dataAreas.undo'), onClick: () => void undo() }

  /** A backup folder name, null in the browser preview, or undefined when it failed (toast shown). */
  const backup = async (): Promise<string | null | undefined> => {
    try {
      return await backupBeforeChange()
    } catch (err) {
      toast.error(t('dataAreas.backup.failed', { error: errorMessage(err) }))
      return undefined
    }
  }

  const exportArea = async (area: AreaKind) => {
    try {
      const name = areaFileName(t(`dataAreas.areas.${area}.fileWord`), today)
      const path = await exportDataArea(area, name)
      if (path) toast.success(t('dataAreas.exported', { path }))
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  const startImport = async (area: AreaKind) => {
    const text = await pickDataAreaFile()
    if (text === null) return
    const parsed = parseAreaFile(text, area)
    if (parsed.ok) setImporting(parsed.file)
    else if (parsed.place) toast.error(t('dataAreas.errors.damagedAt', { place: parsed.place }))
    else {
      const name = parsed.area ? t(`dataAreas.areas.${parsed.area}.name`) : ''
      toast.error(t(`dataAreas.errors.${parsed.error}`, { area: name }))
    }
  }

  const confirmImport = async (replace: boolean, choices: ProjectChoices = {}) => {
    const file = importing
    if (!file) return
    setImporting(null)
    if (replace) {
      setBusy(true)
      const made = await backup()
      setBusy(false)
      if (made === undefined) return
    }
    const preview = importDataArea(file, replace, choices)
    if (changesAnything(preview))
      toast.success(importedText(language, preview), { action: undoAction })
    else toast.info(t('dataAreas.importDialog.nothing'))
  }

  // Nothing is written before the user confirmed: no backup for a cancelled question.
  const startDelete = async (scope: DeleteScope) => setDeleting({ scope })

  const confirmDelete = async () => {
    const pending = deleting
    if (!pending) return
    setDeleting(null)
    setBusy(true)
    const made = await backup()
    setBusy(false)
    if (made === undefined) return
    deleteDataArea(pending.scope)
    const backupLine = made ? ' ' + t('dataAreas.backup.made', { name: made }) : ''
    toast.success(t(`dataAreas.deleteDialog.deleted.${pending.scope}`) + backupLine, {
      action: undoAction
    })
  }

  return {
    busy,
    importing,
    deleting,
    exportArea,
    startImport,
    confirmImport,
    cancelImport: () => setImporting(null),
    startDelete,
    confirmDelete,
    cancelDelete: () => setDeleting(null)
  }
}
