import type {
  LegacyImportResult,
  LegacyImportWarning,
  StatementWarning,
  StatementWarningCode
} from '../../types'
import type { GfosParseResult } from '../gfosPaste'
import type { ParsedSapBookings } from '../sapBookings/types'
import { shortText } from './text'
import type { ImportProblem, ImportProblemConsequence, ImportProblemReason } from './types'

/**
 * The problems of one read file in the shared shape (`ImportProblem`), from
 * what each reader already reports: GFOS skipped lines, SAP time statement
 * warnings, SAP bookings lines that are no booking lines, warnings of the
 * old Excel workbook.
 */

/** Skipped lines of a GFOS paste (always pasted text: file ''). */
export function gfosProblems(parsed: GfosParseResult): ImportProblem[] {
  return parsed.skipped.map((s) => ({
    file: '',
    line: s.lineNo,
    ...(s.date ? { date: s.date } : {}),
    text: shortText(s.text),
    reason: s.reason,
    ...(s.value ? { params: { value: s.value } } : {}),
    consequence: 'lineSkipped'
  }))
}

const STATEMENT: Record<
  StatementWarningCode,
  { reason: ImportProblemReason; consequence: ImportProblemConsequence; param?: string }
> = {
  unreadableLine: { reason: 'unrecognisedLine', consequence: 'lineSkipped' },
  invalidClockTime: { reason: 'invalidClockTime', consequence: 'stampingSkipped', param: 'value' },
  unreadableListLine: {
    reason: 'unreadableListLine',
    consequence: 'lineSkipped',
    param: 'section'
  },
  dayOutsidePeriod: { reason: 'dayOutsidePeriod', consequence: 'daySkipped' },
  duplicateDay: { reason: 'duplicateDay', consequence: 'daySkipped' },
  noDayValues: { reason: 'noDayValues', consequence: 'readWithoutValues' },
  weekSumMismatch: { reason: 'weekSumMismatch', consequence: 'checkWeek' },
  endBeforeStart: { reason: 'endBeforeStart', consequence: 'stampingSkipped' },
  noColumnHeader: { reason: 'noColumnHeader', consequence: 'readByOrder' },
  unreadablePeriod: { reason: 'unreadablePeriod', consequence: 'periodSkipped' },
  unreadableFigure: { reason: 'unreadableFigure', consequence: 'valueMissing', param: 'label' },
  noPeriod: { reason: 'noPeriod', consequence: 'periodSkipped' },
  noDayTable: { reason: 'noDayTable', consequence: 'periodSkipped' }
}

/** The warnings of one SAP time statement file. */
export function statementProblems(
  file: string,
  warnings: readonly StatementWarning[]
): ImportProblem[] {
  return warnings.map((w) => {
    const { reason, consequence, param } = STATEMENT[w.code]
    return {
      file,
      line: w.lineNo,
      ...(w.date ? { date: w.date } : {}),
      ...(w.text ? { text: shortText(w.text) } : {}),
      reason,
      ...(param && w.value ? { params: { [param]: w.value } } : {}),
      consequence
    }
  })
}

/** The lines of one SAP bookings file (or the pasted text) that are no booking lines. */
export function sapBookingsProblems(parsed: ParsedSapBookings): ImportProblem[] {
  return parsed.unread.map((u) => ({
    file: parsed.file,
    line: u.line,
    text: shortText(u.text),
    reason: u.reason,
    ...(u.value !== undefined ? { params: { value: u.value } } : {}),
    consequence: 'lineSkipped'
  }))
}

function legacyProblem(file: string, w: LegacyImportWarning): ImportProblem {
  switch (w.code) {
    case 'unknownMarker':
      return problem(file, w, 'markerIgnored', { marker: w.marker })
    case 'hoursWithoutProject':
      // A whole column: the reason names it ("column AB"), so no cell in "where".
      return {
        file,
        reason: w.code,
        params: { column: w.column, days: w.days },
        consequence: 'hoursSkipped'
      }
    case 'endBeforeStart':
    case 'endWithoutStart':
      return problem(file, w, 'cellSkipped')
    case 'unreadableTime':
      return { ...problem(file, w, 'cellSkipped'), column: w.cell, ...valueText(w.value) }
    case 'unreadableHours':
    case 'negativeHours':
      return { ...problem(file, w, 'cellSkipped', { value: w.value }), column: w.cell }
    case 'unreadableDate':
      return {
        file,
        column: w.cell,
        reason: w.code,
        params: { value: w.value },
        consequence: 'lineSkipped'
      }
    case 'unreadableFlextimeStart':
      return {
        file,
        column: w.cell,
        reason: w.code,
        params: { value: w.value },
        consequence: 'startNotSet'
      }
    case 'holidayWithoutName':
      return problem(file, w, 'holidaySkipped')
    case 'duplicateDate':
      return {
        ...problem(file, w, w.merged ? 'rowsMerged' : 'countedOnce', { other: w.otherRow }),
        column: w.cell
      }
    case 'formulaError':
      return { ...problem(file, w, 'cellSkipped', { value: w.value }), column: w.cell }
    case 'formulaWithoutResult':
      return { ...problem(file, w, 'cellSkipped'), column: w.cell }
  }
}

function problem(
  file: string,
  w: { code: ImportProblemReason; date: string },
  consequence: ImportProblemConsequence,
  params?: ImportProblem['params']
): ImportProblem {
  return { file, date: w.date, reason: w.code, ...(params ? { params } : {}), consequence }
}

function valueText(value: string | undefined): { text?: string } {
  return value ? { text: shortText(value) } : {}
}

/** The warnings of the old Excel workbook (the cell named in `column`). */
export function legacyProblems(result: LegacyImportResult): ImportProblem[] {
  return result.warnings.map((w) => legacyProblem(result.fileName, w))
}
