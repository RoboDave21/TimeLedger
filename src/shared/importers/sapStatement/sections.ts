import type { Hc, StatementTransfer, StatementWageType } from '../../types'
import { parseSapDate, parseSapHc } from './tokens'

/**
 * Readers for the blocks after the day table: the totals ("Summenübersicht"),
 * the flextime transfers ("Zeitumbuchungen") and the dated wage types
 * ("Zeitlohnarten"). Each takes one line and returns what it found.
 */

export type SectionName = 'header' | 'days' | 'summary' | 'transfers' | 'wageTypes' | 'end'

/** Section titles; an encoding mix-up of "ü" must not hide "Summenübersicht". */
export function sectionTitle(line: string): SectionName | null {
  const text = line.trim()
  if (/^zeitnachweisliste$/i.test(text)) return 'header'
  if (/^einzelergebnisse$/i.test(text)) return 'days'
  if (/^summen\S{0,3}bersicht$/i.test(text)) return 'summary'
  if (/^zeitumbuchungen$/i.test(text)) return 'transfers'
  if (/^zeitlohnarten$/i.test(text)) return 'wageTypes'
  if (/^anzahl der selektierten/i.test(text)) return 'end'
  return null
}

/** "Auswertungszeitraum 01.11.2026 30.11.2026" */
export function periodRange(line: string): { from: string; to: string } | null {
  const m = /Auswertungszeitraum\s+(\d{1,2}\.\d{1,2}\.\d{4})\s+(\d{1,2}\.\d{1,2}\.\d{4})/i.exec(
    line
  )
  if (!m) return null
  const from = parseSapDate(m[1]!)
  const to = parseSapDate(m[2]!)
  return from && to && from <= to ? { from, to } : null
}

const NUM = '(-?[\\d.]+,\\d{2}-?)'

function labelled(line: string, label: RegExp): Hc | null {
  const m = new RegExp(label.source + '\\s+' + NUM, 'i').exec(line)
  return m ? parseSapHc(m[1]!) : null
}

export interface SummaryValues {
  flexStartHc?: Hc
  flexEndHc?: Hc
  vacationRemainingHc?: Hc
}

/** The three figures the check uses; a line holds up to three label/value pairs. */
export function summaryValues(line: string): SummaryValues {
  const out: SummaryValues = {}
  const start = labelled(line, /GLZ-Saldo\s+Vorperiode/)
  const end = labelled(line, /GLZ-Saldo\s+akt\.?\s*Periode/)
  const vacation = labelled(line, /Resturlaub/)
  if (start !== null) out.flexStartHc = start
  if (end !== null) out.flexEndHc = end
  if (vacation !== null) out.vacationRemainingHc = vacation
  return out
}

/** Lines of a block that carry nothing: the list's head row, dots, rules. */
export function isDecorLine(line: string): boolean {
  const text = line.trim()
  return text === '' || /^[=\-.|_\s]+$/.test(text) || /^\|?\s*beginn\s+ende/i.test(text)
}

/** " 11.11.2026 11.11.2026  0005 Umbuchung: GLZ-Saldo   10,00-" */
export function transferLine(line: string): StatementTransfer | null {
  const m = new RegExp(
    '^\\s*\\|?\\s*(\\d{1,2}\\.\\d{1,2}\\.\\d{4})\\s+(\\d{1,2}\\.\\d{1,2}\\.\\d{4})\\s+(\\S+)\\s+(.*?)\\s+' +
      NUM +
      '\\s*\\|?\\s*$'
  ).exec(line)
  if (!m) return null
  const from = parseSapDate(m[1]!)
  const to = parseSapDate(m[2]!)
  const hc = parseSapHc(m[5]!)
  if (!from || !to || hc === null) return null
  return { from, to, code: m[3]!, text: m[4]!.trim(), hc }
}

/** "0KZV Kernzeitverletzung       13.11.2026       0,18" */
export function wageTypeLine(line: string): StatementWageType | null {
  const m = new RegExp(
    '^\\s*(\\S{4})\\s+(.*?)\\s+(\\d{1,2}\\.\\d{1,2}\\.\\d{4})\\s+' + NUM + '\\s*$'
  ).exec(line)
  if (!m) return null
  const date = parseSapDate(m[3]!)
  const hc = parseSapHc(m[4]!)
  if (!date || hc === null) return null
  return { code: m[1]!, text: m[2]!.trim(), date, hc }
}

/** Is this wage type a core-time violation? */
export function isCoreTimeViolation(w: StatementWageType): boolean {
  return w.code.toUpperCase() === '0KZV' || /kernzeit/i.test(w.text)
}
