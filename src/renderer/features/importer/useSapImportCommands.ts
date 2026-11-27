/**
 * What the buttons of Import > SAP time statements do: choose files, a whole
 * folder or drop them (read and parsed in main; only the parsed statements
 * arrive here), add more files to the preview, take everything over (one
 * undo step, confirmed by a toast with "Undo"), start again. Doc: docs/features/sap-old-years-import.md.
 */
import type { SapStatementBatch } from '@shared/types'
import {
  errorMessage,
  importSapStatements,
  openDroppedSapStatements,
  pickSapStatementFolder,
  pickSapStatements,
  undo
} from '@renderer/data'
import { useLanguage, useT } from '@renderer/i18n'
import { toast } from '@renderer/ui'
import { sapImportTexts } from './logic/sapImportText'
import {
  addSapImportFiles,
  readyState,
  setSapImport,
  setSapImportDone,
  useSapImportUi
} from './state/sapImportUi'

export interface SapImportCommands {
  /** The file dialog, or dropped files (drag and drop) instead. */
  pickFiles: (dropped?: File[]) => Promise<void>
  pickFolder: () => Promise<void>
  /** More files into the preview (the dialog); the read ones stay. */
  addFiles: () => Promise<void>
  apply: () => void
  /** Back to the entry card. */
  restart: () => void
}

export function useSapImportCommands(): SapImportCommands {
  const t = useT()
  const lang = useLanguage()

  const read = async (load: () => Promise<SapStatementBatch | null>): Promise<void> => {
    const before = useSapImportUi.getState().state
    setSapImport({ status: 'reading' })
    try {
      const batch = await load()
      if (!batch) setSapImport(before.status === 'reading' ? { status: 'idle' } : before)
      else if (batch.files.length === 0)
        setSapImport({ status: 'error', message: t('sapImport.noStatements') })
      else setSapImport(readyState(batch))
    } catch (err) {
      setSapImport({
        status: 'error',
        message: t('sapImport.readFailed', { error: errorMessage(err) })
      })
    }
  }

  return {
    pickFiles: (dropped) =>
      read(() => (dropped ? openDroppedSapStatements(dropped) : pickSapStatements())),

    pickFolder: () => read(pickSapStatementFolder),

    addFiles: async () => {
      try {
        const batch = await pickSapStatements()
        if (batch) addSapImportFiles(batch)
      } catch (err) {
        toast.error(t('sapImport.readFailed', { error: errorMessage(err) }))
      }
    },

    apply: () => {
      const { state, vacationYearStart } = useSapImportUi.getState()
      if (state.status !== 'ready') return
      try {
        const done = importSapStatements(
          state.files,
          sapImportTexts(lang),
          vacationYearStart ? { vacationYearStart } : {}
        )
        setSapImportDone(done)
        const text =
          done.days === 0
            ? t('sapImport.appliedOther')
            : done.days === 1
              ? t('sapImport.appliedOne')
              : t('sapImport.applied', { count: done.days })
        // The done state hides by itself after undo (the preview shows again).
        toast.success(text, { action: { label: t('importer.undo'), onClick: () => void undo() } })
      } catch (err) {
        toast.error(errorMessage(err))
      }
    },

    restart: () => setSapImport({ status: 'idle' })
  }
}
