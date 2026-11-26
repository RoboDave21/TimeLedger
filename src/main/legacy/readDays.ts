import type { Worksheet } from 'exceljs'
import { intervalNoteFields } from '@shared/importers'
import type {
  Absence,
  IsoDate,
  LegacyImportDay,
  LegacyImportProject,
  LegacyImportWarning,
  TimeInterval
} from '@shared/types'
import {
  cellAt,
  clockOf,
  columnLetters,
  dateOf,
  isBlank,
  numberOf,
  textOf,
  type Plain
} from './cellValue'
import { gfosNoteKey, type GfosNotes } from './readGfosNotes'
import { columnOfKey, projectKey } from './readProjects'
import { HOURS_SHEET, MARKERS, PROJECT_BLOCKS } from './layout'

/**
 * Day rows of the "Stunden" sheet: a row is a day when column 3 holds a date.
 * Reads the marker, clock intervals, project hours and comment. Days without
 * any content are left out. Problems become structured warnings.
 */

export interface DayRows {
  days: LegacyImportDay[]
  /** Every date row (also empty days), for the year and the flextime start date. */
  dates: IsoDate[]
  warnings: LegacyImportWarning[]
}

interface Ctx {
  ws: Worksheet
  projectColumns: Set<number>
  notes: GfosNotes
  warnings: LegacyImportWarning[]
  /** Column -> number of rows with hours in a column without a project name. */
  orphanHours: Map<number, number>
}

function markerAbsence(
  ctx: Ctx,
  row: number,
  date: IsoDate
): { absence?: Absence; marker: boolean } {
  const value = cellAt(ctx.ws, row, HOURS_SHEET.markerColumn)
  // A marker written by a formula into a time-formatted cell (the workbook does
  // this on public holidays) arrives from exceljs as an invalid Date: the text
  // is lost. It is a marker, not a clock time, so the day has nothing to import.
  if (value instanceof Date && Number.isNaN(value.getTime())) return { marker: true }
  if (typeof value !== 'string' || clockOf(value) !== null || value.trim() === '')
    return { marker: false }
  const marker = value.trim().toUpperCase()
  if (marker === MARKERS.vacation) return { absence: { type: 'vacation' }, marker: true }
  if (marker === MARKERS.flextime) return { absence: { type: 'flextime' }, marker: true }
  if (marker !== MARKERS.publicHoliday)
    ctx.warnings.push({ code: 'unknownMarker', date, marker: value.trim() })
  return { marker: true }
}

function unreadableTime(
  date: IsoDate,
  column: number,
  row: number,
  value: Plain
): LegacyImportWarning {
  const text = textOf(value)
  return {
    code: 'unreadableTime',
    date,
    cell: `${columnLetters(column)}${row}`,
    ...(text ? { value: text } : {})
  }
}

function readIntervals(ctx: Ctx, row: number, date: IsoDate, hasMarker: boolean): TimeInterval[] {
  const out: TimeInterval[] = []
  for (const [startCol, endCol] of HOURS_SHEET.timePairs) {
    const startValue = cellAt(ctx.ws, row, startCol)
    const endValue = cellAt(ctx.ws, row, endCol)
    const skipStart = hasMarker && startCol === HOURS_SHEET.markerColumn
    const start = skipStart ? null : clockOf(startValue)
    const end = clockOf(endValue)
    if (!skipStart && start === null && !isBlank(startValue)) {
      ctx.warnings.push(unreadableTime(date, startCol, row, startValue))
      continue
    }
    if (end === null && !isBlank(endValue)) {
      ctx.warnings.push(unreadableTime(date, endCol, row, endValue))
      continue
    }
    if (start === null) {
      if (end !== null) ctx.warnings.push({ code: 'endWithoutStart', date })
      continue
    }
    if (end !== null && end < start) {
      ctx.warnings.push({ code: 'endBeforeStart', date })
      continue
    }
    const note = ctx.notes.get(gfosNoteKey(date, start))
    out.push({ start, end, ...(note ? intervalNoteFields(note) : { kind: 'office' }) })
  }
  return out.sort((a, b) => a.start - b.start)
}

function readAllocations(ctx: Ctx, row: number, date: IsoDate): LegacyImportDay['allocations'] {
  const out: LegacyImportDay['allocations'] = []
  for (const block of PROJECT_BLOCKS) {
    for (let column = block.from; column <= block.to; column++) {
      const raw = cellAt(ctx.ws, row, column)
      const value = numberOf(raw)
      const cell = `${columnLetters(column)}${row}`
      // Text where hours belong ("7,5" typed as text) and negative hours are said, not dropped.
      if (value === null && typeof raw === 'string' && /\d/.test(raw))
        ctx.warnings.push({ code: 'unreadableHours', date, cell, value: textOf(raw) })
      if (value !== null && value < 0)
        ctx.warnings.push({ code: 'negativeHours', date, cell, value: String(value) })
      if (value === null || value <= 0) continue
      const hc = Math.round(value * 100)
      if (hc <= 0) continue
      if (ctx.projectColumns.has(column)) out.push({ projectKey: projectKey(column), hc })
      else ctx.orphanHours.set(column, (ctx.orphanHours.get(column) ?? 0) + 1)
    }
  }
  return out
}

function readDay(ctx: Ctx, row: number, date: IsoDate): LegacyImportDay | null {
  const { absence, marker } = markerAbsence(ctx, row, date)
  const intervals = readIntervals(ctx, row, date, marker)
  const allocations = readAllocations(ctx, row, date)
  const note = textOf(cellAt(ctx.ws, row, HOURS_SHEET.commentColumn))
  if (intervals.length === 0 && allocations.length === 0 && !absence && note === '') return null
  const day: LegacyImportDay = { date, intervals, allocations }
  if (absence) day.absence = absence
  if (note !== '') day.note = note
  return day
}

export function readDays(
  ws: Worksheet,
  projects: LegacyImportProject[],
  notes: GfosNotes
): DayRows {
  const projectColumns = new Set(projects.map((p) => columnOfKey(p.key)))
  const ctx: Ctx = { ws, projectColumns, notes, warnings: [], orphanHours: new Map() }
  const days: LegacyImportDay[] = []
  const dates: IsoDate[] = []
  for (let row = HOURS_SHEET.firstDayRow; row <= ws.rowCount; row++) {
    const dateCell = cellAt(ws, row, HOURS_SHEET.dateColumn)
    const date = dateOf(dateCell)
    if (!date) {
      // "31.02.2026" typed as text: no day row, but said.
      if (typeof dateCell === 'string' && /\d{1,2}[./]\d{1,2}[./]\d{2,4}/.test(dateCell))
        ctx.warnings.push({
          code: 'unreadableDate',
          cell: `${columnLetters(HOURS_SHEET.dateColumn)}${row}`,
          value: textOf(dateCell)
        })
      continue
    }
    dates.push(date)
    const day = readDay(ctx, row, date)
    if (day) days.push(day)
  }
  for (const [column, count] of [...ctx.orphanHours].sort(([a], [b]) => a - b)) {
    ctx.warnings.push({ code: 'hoursWithoutProject', column: columnLetters(column), days: count })
  }
  return { days, dates, warnings: ctx.warnings }
}
