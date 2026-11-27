import {
  applySapImport,
  planSapImport,
  type SapImportOptions,
  type SapImportTexts
} from '@shared/importers'
import type { AppData, IsoDate, SapStatementFile } from '@shared/types'
import { commit } from '../history'
import { useAppStore } from '../store'

/** What the import of old years wrote (for the toast and the done state). */
export interface SapStatementsImported {
  /** Days filled (clock times and whole days). */
  days: number
  /** The first filled day (where "Open in Timesheet" goes), or null. */
  firstDate: IsoDate | null
  /**
   * The days and SAP balances right after the import, to tell whether it was
   * undone (the same objects are still current or in the undo history).
   */
  written: Pick<AppData, 'days' | 'sapBalances'>
}

/**
 * Takes over many SAP time statements of old years as ONE undo step ("Take
 * over SAP time statements"): the empty days, public holidays, flextime start,
 * payout rows, months without payout and corrections, the vacation year
 * start, carry-overs and corrections, and SAP's monthly balances
 * (sapBalances.json). Planned again on the current data with the same
 * choices (`options`: a vacation year start the user confirmed), exactly
 * like the preview shows it; a day that has data by now is never overwritten.
 * Doc: docs/features/sap-old-years-import.md.
 */
export function importSapStatements(
  files: readonly SapStatementFile[],
  texts: SapImportTexts,
  options: SapImportOptions = {}
): SapStatementsImported {
  const { today } = useAppStore.getState()
  let days = 0
  let firstDate: IsoDate | null = null
  commit('importSapStatements', (data) => {
    const plan = planSapImport(data, files, today, options)
    const filled = plan.days.filter((d) => d.kind === 'times' || d.kind === 'absence')
    days = filled.length
    firstDate = filled.reduce<IsoDate | null>(
      (a, d) => (a === null || d.date < a ? d.date : a),
      null
    )
    return applySapImport(data, plan, texts)
  })
  const { data } = useAppStore.getState()
  return { days, firstDate, written: { days: data.days, sapBalances: data.sapBalances } }
}
