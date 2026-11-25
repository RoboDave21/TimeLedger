/**
 * Which files the Import and Check screens take by drag and drop - the same
 * endings and counts as their open dialogs. Checked by the drop area before
 * anything is read and by the main process again (ipc/dropHandlers.ts).
 * Doc: docs/features/sap-statement-check.md ("Drag and drop").
 */
import type { FileDropRule } from '../util/fileDrop'

/**
 * The places that open a file: SAP time statement (Check), many SAP time
 * statements (Import > SAP time statements), text lists (project lists, SAP
 * bookings), old Excel workbook.
 */
export type FileDropKind = 'sapStatement' | 'sapStatements' | 'textFiles' | 'legacyExcel'

/** Old years come as one statement per month: some 110 files for nine years; room for more. */
export const MAX_SAP_STATEMENT_FILES = 400

/**
 * Text lists (project lists, SAP bookings): old years of SAP bookings come as
 * one file per calendar week - some 130 files for four years; room for more.
 */
export const MAX_TEXT_FILES = 400

export const FILE_DROP_RULES: Record<FileDropKind, FileDropRule> = {
  sapStatement: { extensions: ['txt'], multiple: false },
  sapStatements: { extensions: ['txt'], multiple: true, max: MAX_SAP_STATEMENT_FILES },
  textFiles: { extensions: ['txt', 'xls'], multiple: true, max: MAX_TEXT_FILES },
  legacyExcel: { extensions: ['xlsx', 'xlsm'], multiple: false }
}
