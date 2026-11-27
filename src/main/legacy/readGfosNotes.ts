import type { Worksheet } from 'exceljs'
import type { ClockMinutes, IsoDate } from '@shared/types'
import { cellAt, clockOf, dateOf, textOf, usedRows } from './cellValue'
import { GFOS_SHEET } from './layout'

/**
 * The optional "GFOS" sheet holds the time system's bookings with their notes
 * ("Homeoffice", "Arztbesuch", ...). Returns the note per date and start time,
 * so the day reader can give each interval its kind and note.
 */

export type GfosNotes = Map<string, string>

export function gfosNoteKey(date: IsoDate, start: ClockMinutes): string {
  return `${date}|${start}`
}

export function readGfosNotes(ws: Worksheet | undefined): GfosNotes {
  const notes: GfosNotes = new Map()
  if (!ws) return notes
  for (const row of usedRows(ws, GFOS_SHEET.firstRow)) {
    const date = dateOf(cellAt(ws, row, GFOS_SHEET.dateColumn))
    const start = clockOf(cellAt(ws, row, GFOS_SHEET.startColumn))
    const note = textOf(cellAt(ws, row, GFOS_SHEET.noteColumn))
    if (date && start !== null && note !== '') notes.set(gfosNoteKey(date, start), note)
  }
  return notes
}

export function readFirstName(ws: Worksheet | undefined): string {
  return ws ? textOf(cellAt(ws, GFOS_SHEET.firstName.row, GFOS_SHEET.firstName.column)) : ''
}
