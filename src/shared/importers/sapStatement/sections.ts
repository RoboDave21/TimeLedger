import type { Hc, IsoDate, StatementTransfer, StatementWageType } from '../../types'
import { parseSapDate, parseSapHc } from './tokens'

/**
 * Readers for the blocks after the day table: the totals ("Summenübersicht"),
 * the flextime transfers ("Zeitumbuchungen") and the dated wage types
 * ("Zeitlohnarten"). Each takes one line and returns what it found.
 */

export type SectionName =
  'header' | 'days' | 'provisional' | 'summary' | 'transfers' | 'wageTypes' | 'end'

/** Section titles; an encoding mix-up of "ü" / "ä" must not hide "Summenübersicht". */
export function sectionTitle(line: string): SectionName | null {
  const text = line.trim()
  if (/^zeitnachweisliste$/i.test(text)) return 'header'
  if (/^einzelergebnisse$/i.test(text)) return 'days'
  // A statement printed before the month end: its planned days ("Vorläufige Einzelergebnisse").
  if (/^vorl\S{1,3}ufige\s+einzelergebnisse$/i.test(text)) return 'provisional'
  if (/^summen\S{0,3}bersicht$/i.test(text)) return 'summary'
  if (/^zeitumbuchungen$/i.test(text)) return 'transfers'
  if (/^zeitlohnarten$/i.test(text)) return 'wageTypes'
  if (/^anzahl der selektierten/i.test(text)) return 'end'
  return null
}

/** "Auswertungszeitraum 01.11.2026 30.11.2026", up to 10/2025 "01.10.2025 - 31.10.2025". */
export function periodRange(line: string): { from: string; to: string } | null {
  const m =
    /Auswertungszeitraum\s+(\d{1,2}\.\d{1,2}\.\d{4})\s*[-\s]\s*(\d{1,2}\.\d{1,2}\.\d{4})/i.exec(
      line
    )
  if (!m) return null
  const from = parseSapDate(m[1]!)
  const to = parseSapDate(m[2]!)
  return from && to && from <= to ? { from, to } : null
}

/** "gedruckt am: 05.12.2026" of the page header (only the date is read). */
export function printedDate(line: string): IsoDate | null {
  const m = /gedruckt\s+am\s*:?\s+(\d{1,2}\.\d{1,2}\.\d{4})/i.exec(line)
  return m ? parseSapDate(m[1]!) : null
}

const NUM = '(-?[\\d.]+,\\d{2}-?)'

function labelled(line: string, label: RegExp): Hc | null {
  const m = new RegExp(label.source + '\\s+' + NUM, 'i').exec(line)
  return m ? parseSapHc(m[1]!) : null
}

/** The labels of the figures the check uses, as SAP prints them. */
const SUMMARY_LABELS: { label: RegExp; name: string }[] = [
  { label: /GLZ-Saldo\s+Vorperiode/, name: 'GLZ-Saldo Vorperiode' },
  { label: /GLZ-Saldo\s+akt\.?\s*Periode/, name: 'GLZ-Saldo akt. Periode' },
  { label: /Resturlaub/, name: 'Resturlaub' }
]

/** Labels of the line that stand without a readable value ("GLZ-Saldo Vorperiode 12.5x"). */
export function summaryLabelsWithoutValue(line: string): string[] {
  return SUMMARY_LABELS.filter(
    ({ label }) => new RegExp(label.source, 'i').test(line) && labelled(line, label) === null
  ).map((l) => l.name)
}

/**
 * The "Auswertungszeitraum" part of a header line with its (unreadable)
 * dates - never the rest of the line (name, number). null without digits
 * after the label (then it is no failed period line).
 */
export function periodLabelText(line: string): string | null {
  const m = /Auswertungszeitraum\s*:?\s*([\d.\s-]{0,30})/i.exec(line)
  return m && /\d/.test(m[1]!) ? m[0].trim() : null
}

export interface SummaryValues {
  flexStartHc?: Hc
  flexEndHc?: Hc
  vacationRemainingHc?: Hc
  shortTimeHc?: Hc
}

/** The figures the check uses (and "KUA STD."); a line holds up to three label/value pairs. */
export function summaryValues(line: string): SummaryValues {
  const out: SummaryValues = {}
  const start = labelled(line, /GLZ-Saldo\s+Vorperiode/)
  const end = labelled(line, /GLZ-Saldo\s+akt\.?\s*Periode/)
  const vacation = labelled(line, /Resturlaub/)
  const shortTime = labelled(line, /KUA\s+STD\.?/)
  if (shortTime !== null) out.shortTimeHc = shortTime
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

/**
 * The subheader over the overtime columns ("====  Mehrarbeit  Üstd. 50 %
 * Üstd. 100 %"): "Mehrarbeit" on a line without a leading day number and
 * without a clock time. A day or stamping line that holds the word (a label
 * or note) is read like any other.
 */
export function isOvertimeSubheader(line: string): boolean {
  return (
    /mehrarbeit/i.test(line) && !/^\s*\|?\s*\d{1,2}\b/.test(line) && !/\d{1,2}:\d{2}/.test(line)
  )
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

/**
 * "01.04.2020 31.12.9999  KUA  Kurzarbeit  1,00": short-time work as a status
 * from that date, not an hours transfer.
 */
export function isShortTimeStatus(t: StatementTransfer): boolean {
  return t.code.toUpperCase() === 'KUA' || /^kurzarbeit/i.test(t.text)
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
