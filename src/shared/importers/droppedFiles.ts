/**
 * Which files the Import and Check screens take by drag and drop - the same
 * endings and counts as their open dialogs. Checked by the drop area before
 * anything is read and by the main process again (ipc/dropHandlers.ts).
 * Doc: docs/features/sap-statement-check.md ("Drag and drop").
 */
import type { FileDropRule } from '../util/fileDrop'

/** The places that open a file: SAP time statement, text lists (project lists, SAP bookings), old Excel workbook. */
export type FileDropKind = 'sapStatement' | 'textFiles' | 'legacyExcel'

export const FILE_DROP_RULES: Record<FileDropKind, FileDropRule> = {
  sapStatement: { extensions: ['txt'], multiple: false },
  textFiles: { extensions: ['txt', 'xls'], multiple: true },
  legacyExcel: { extensions: ['xlsx', 'xlsm'], multiple: false }
}
