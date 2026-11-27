import type { Hc } from '../../types'
import { documentNoOf, guessPeriod } from './guess'
import type { ParsedSapBookings, SapBookingLine, SapUnreadLine, SapUnreadReason } from './types'

/**
 * Reads the SAP list export of booked hours: tab-separated text, one line
 * per receiver - line number, two org numbers, receiver (PSP element or cost
 * center), hours (German format, right-aligned with spaces), unit ("H",
 * older files "STD"), personnel number, the free booking text, an EUR
 * amount, "EUR", a number. The columns are found from the unit: the hours
 * stand right before it and the receiver before them, so an extra or a
 * missing column in front does not matter. Blank lines and lines without any
 * digit (headings) are ignored; other lines that do not fit are listed with
 * the reason and the failing cell. Pure (the bytes are decoded before).
 */
export function parseSapBookings(text: string, file: string): ParsedSapBookings {
  const lines: SapBookingLine[] = []
  const unread: SapUnreadLine[] = []
  const personnelNos: string[] = []
  const rows = text.replace(/^﻿/, '').split(/\r\n|\r|\n/)
  rows.forEach((raw, index) => {
    if (raw.trim() === '' || !/\d/.test(raw)) return
    // "*" / "**" in front: a subtotal of SAP's list, no booking (it would count twice).
    if (raw.trimStart().startsWith('*')) {
      unread.push({ line: index + 1, text: raw.trim(), reason: 'subtotalLine' })
      return
    }
    const parsed = parseLine(raw, index + 1)
    if (!parsed) {
      unread.push({ line: index + 1, text: raw.trim(), ...unreadReason(raw) })
      return
    }
    lines.push(parsed)
    if (parsed.personnelNo !== '' && !personnelNos.includes(parsed.personnelNo))
      personnelNos.push(parsed.personnelNo)
  })
  const documentNo = documentNoOf(file)
  return {
    file,
    ...(documentNo ? { documentNo } : {}),
    lines,
    unread,
    totalHc: lines.reduce((s, l) => s + l.hc, 0),
    personnelNos,
    guess: guessPeriod(
      file,
      lines.map((l) => l.text)
    )
  }
}

const UNITS = new Set(['H', 'STD'])

function parseLine(raw: string, line: number): SapBookingLine | null {
  const cells = raw.split('\t').map((c) => c.trim())
  for (let u = 2; u < cells.length; u++) {
    if (!UNITS.has(cells[u].toUpperCase())) continue
    const hc = parseSapHours(cells[u - 1])
    const code = cells[u - 2].replace(/\s+/g, '').toUpperCase()
    if (hc === null || !isReceiver(code)) continue
    return {
      line,
      code,
      hc,
      unit: cells[u].toUpperCase(),
      personnelNo: (cells[u + 1] ?? '').replace(/^0+(?=\d)/, ''),
      text: cells[u + 2] ?? ''
    }
  }
  return null
}

const receiverOf = (cell: string): string => cell.replace(/\s+/g, '').toUpperCase()

/** Why a line is no booking line (the first cell that fails, from the unit). */
function unreadReason(raw: string): { reason: SapUnreadReason; value?: string } {
  const cells = raw.split('\t').map((c) => c.trim())
  const unit = cells.findIndex((c, i) => i >= 2 && UNITS.has(c.toUpperCase()))
  if (unit >= 0) {
    const hours = cells[unit - 1]
    if (isAmbiguousHours(hours)) return { reason: 'ambiguousHours', value: hours }
    if (parseSapHours(hours) === null) return { reason: 'invalidHours', value: hours }
    return { reason: 'invalidReceiver', value: cells[unit - 2] }
  }
  for (let u = 2; u < cells.length; u++) {
    const looksLikeUnit = /^[A-Za-zÄÖÜäöü]{1,5}$/.test(cells[u])
    if (
      looksLikeUnit &&
      parseSapHours(cells[u - 1]) !== null &&
      isReceiver(receiverOf(cells[u - 2]))
    )
      return { reason: 'unknownUnit', value: cells[u] }
  }
  return { reason: 'noUnit' }
}

/** A PSP element or a cost center: letters, digits and dots, at least one digit. */
function isReceiver(code: string): boolean {
  return /^[A-Z0-9][A-Z0-9.\-/]*$/.test(code) && /\d/.test(code)
}

/**
 * Hours as SAP writes them, German format: "30", "42,500", "1.234,5", with a
 * minus in front or behind ("2,5-") for a correction. Dots before a comma,
 * or several dots ("12.345.678"), are thousands separators; a single dot
 * with one, two or four and more digits after it is a decimal point
 * ("42.5"). A single dot with exactly three digits and no comma ("7.500") is
 * ambiguous - 7.5 h from an English SAP session or 7,500 h - and refused
 * (`isAmbiguousHours`). More than two decimals are rounded half up (away
 * from zero). null when it is not a number.
 */
export function parseSapHours(text: string): Hc | null {
  if (isAmbiguousHours(text)) return null
  let s = text.replace(/\s+/g, '').replace(/−/g, '-')
  let negative = false
  if (s.startsWith('-')) {
    negative = true
    s = s.slice(1)
  } else if (s.endsWith('-')) {
    negative = true
    s = s.slice(0, -1)
  }
  let whole: string
  let frac: string
  if (/^\d{1,3}(\.\d{3})*(,\d*)?$/.test(s) || /^\d*(,\d*)?$/.test(s)) {
    const [w, f = ''] = s.split(',')
    whole = w.replace(/\./g, '')
    frac = f
  } else if (/^\d+\.\d{1,2}$/.test(s) || /^\d+\.\d{4,}$/.test(s)) {
    ;[whole, frac] = s.split('.')
  } else {
    return null
  }
  if (whole === '' && frac === '') return null
  const padded = (frac + '000').slice(0, 3)
  // Half up decided by the third decimal alone (further digits cannot change it).
  const hc =
    Number(whole || '0') * 100 + Number(padded.slice(0, 2)) + (Number(padded[2]) >= 5 ? 1 : 0)
  if (!Number.isSafeInteger(hc)) return null
  return negative && hc !== 0 ? -hc : hc
}

/** "7.500", "1.234-": one dot, exactly three digits after it, no comma - decimal point or thousands? */
export function isAmbiguousHours(text: string): boolean {
  return /^[-−]?\d{1,3}\.\d{3}-?$/.test(text.replace(/\s+/g, ''))
}
