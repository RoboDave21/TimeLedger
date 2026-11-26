/**
 * The flows of "Your data": export an area, pick a file and preview it,
 * apply it (a backup first when it replaces), and delete an area or
 * everything (a backup first, then the question). Wrong files and failed
 * backups become a toast; nothing changes then.
 */
import { useState } from 'react'
import {
  areaFileName,
  parseAreaFile,
  type AreaFile,
  type AreaKind,
  type DeleteScope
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
  backup: string | null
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
    else {
      const name = parsed.area ? t(`dataAreas.areas.${parsed.area}.name`) : ''
      toast.error(t(`dataAreas.errors.${parsed.error}`, { area: name }))
    }
  }

  const confirmImport = async (replace: boolean) => {
    const file = importing
    if (!file) return
    setImporting(null)
    if (replace) {
      setBusy(true)
      const made = await backup()
      setBusy(false)
      if (made === undefined) return
    }
    const preview = importDataArea(file, replace)
    if (changesAnything(preview))
      toast.success(importedText(language, preview), { action: undoAction })
    else toast.info(t('dataAreas.importDialog.nothing'))
  }

  const startDelete = async (scope: DeleteScope) => {
    setBusy(true)
    const made = await backup()
    setBusy(false)
    if (made !== undefined) setDeleting({ scope, backup: made })
  }

  const confirmDelete = () => {
    const pending = deleting
    if (!pending) return
    setDeleting(null)
    deleteDataArea(pending.scope)
    toast.success(t(`dataAreas.deleteDialog.deleted.${pending.scope}`), { action: undoAction })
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
