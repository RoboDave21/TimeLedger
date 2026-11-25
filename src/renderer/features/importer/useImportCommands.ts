/**
 * What the Import screen's buttons do: paste from the clipboard, write the
 * ticked GFOS days, read and apply the old Excel workbook, jump to the
 * Timesheet. Each data change is one undo step, confirmed by a toast with
 * "Undo".
 */
import { legacyErrorCode, type GfosParseResult, type LegacyImportOptions } from '@shared/importers'
import type { IsoDate, LegacyImportResult } from '@shared/types'
import { goTo } from '@renderer/app/navStore'
import {
  applyDayEntries,
  applyLegacyImport,
  defaultLegacyImportOptions,
  ensureHolidayYears,
  errorMessage,
  getData,
  openDroppedLegacyExcel,
  pickLegacyExcel,
  readClipboardText,
  undo
} from '@renderer/data'
import { useT } from '@renderer/i18n'
import { toast } from '@renderer/ui'
import { writtenDates } from './logic/appliedNote'
import { gfosEntries } from './logic/gfosModel'
import { setApplied, setExcel, setGfosText, setTextFieldOpen, useImportUi } from './state/importUi'

export interface ImportCommands {
  pasteFromClipboard: () => Promise<void>
  clearPaste: () => void
  applyGfos: (parsed: GfosParseResult, dates: IsoDate[]) => void
  /** The file dialog, or a dropped workbook (drag and drop) instead. */
  pickExcel: (dropped?: File) => Promise<void>
  applyExcel: (result: LegacyImportResult, options: LegacyImportOptions) => void
  openTimesheet: (date: IsoDate) => void
}

export function useImportCommands(): ImportCommands {
  const t = useT()
  // The note hides by itself after undo (and comes back on redo).
  const undoAction = { label: t('importer.undo'), onClick: () => void undo() }

  return {
    pasteFromClipboard: async () => {
      let text: string
      try {
        text = await readClipboardText()
      } catch {
        toast.error(t('importer.gfos.clipboardFailed'))
        setTextFieldOpen(true)
        return
      }
      if (text.trim() === '') toast.info(t('importer.gfos.clipboardEmpty'))
      else setGfosText(text)
    },

    clearPaste: () => {
      setGfosText('')
      setTextFieldOpen(false)
    },

    applyGfos: (parsed, dates) => {
      const entries = gfosEntries(getData(), parsed, dates)
      if (entries.length === 0) return
      // Target hours depend on the holidays; make sure the affected years have them.
      ensureHolidayYears([...new Set(entries.map((e) => Number(e.date.slice(0, 4))))])
      try {
        applyDayEntries(entries, 'importClockTimes')
      } catch (err) {
        toast.error(errorMessage(err))
        return
      }
      const count = entries.length
      setGfosText('')
      setTextFieldOpen(false)
      setApplied({
        source: 'gfos',
        dates: writtenDates(entries.map((e) => e.date)),
        days: getData().days
      })
      toast.success(
        count === 1 ? t('importer.gfos.appliedOne') : t('importer.gfos.applied', { count }),
        { action: undoAction }
      )
    },

    pickExcel: async (dropped) => {
      const before = useImportUi.getState().excel
      setExcel({ status: 'reading' })
      try {
        const result = dropped ? await openDroppedLegacyExcel(dropped) : await pickLegacyExcel()
        if (!result) setExcel(before.status === 'reading' ? { status: 'idle' } : before)
        else setExcel({ status: 'ready', result, options: defaultLegacyImportOptions(result) })
      } catch (err) {
        const text = errorMessage(err)
        const code = legacyErrorCode(text)
        const message = code
          ? t(`importer.excel.errors.${code}`)
          : t('importer.excel.errors.other', { error: text })
        setExcel({ status: 'error', message })
      }
    },

    applyExcel: (result, options) => {
      let plan
      try {
        plan = applyLegacyImport(result, options)
      } catch (err) {
        toast.error(errorMessage(err))
        return
      }
      if (!plan) {
        toast.info(t('importer.excel.nothingToDo'))
        return
      }
      setExcel({ status: 'idle' })
      if (plan.entries.length > 0) {
        const dates = writtenDates(plan.entries.map((e) => e.date))
        setApplied({ source: 'excel', dates, days: getData().days })
      }
      toast.success(
        t('importer.excel.applied', {
          days: plan.entries.length,
          projects: plan.projects.newProjects.length
        }),
        { action: undoAction }
      )
    },

    openTimesheet: (date) => goTo('timesheet', { date })
  }
}
