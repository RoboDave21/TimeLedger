/**
 * Shape checks of an area file's content. A file written by TimeLedger always
 * passes; anything else that does not (wrong types, fractional hours, a
 * project id that the file does not carry) makes the file "damaged" rather
 * than half-imported. Each reader returns null for a damaged part.
 */
import type {
  Allocation,
  BookedItem,
  BookingLine,
  BookingRecord,
  Category,
  DayEntry,
  Project,
  ProjectsDoc,
  SubPosition,
  WeekAllocationsDoc,
  YearDays
} from '../types'
import type { BookingsContent, TimesContent } from './types'

type Obj = Record<string, unknown>

const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const isStr = (v: unknown): v is string => typeof v === 'string'
const isInt = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v)
const isDate = (v: unknown): v is string => isStr(v) && /^\d{4}-\d{2}-\d{2}$/.test(v)
const optStr = (v: unknown): boolean => v === undefined || isStr(v)

/** Every element passes, or null. */
function all<T>(list: unknown, read: (v: unknown) => T | null): T[] | null {
  if (!Array.isArray(list)) return null
  const out: T[] = []
  for (const v of list) {
    const r = read(v)
    if (r === null) return null
    out.push(r)
  }
  return out
}

function readCategory(v: unknown): Category | null {
  if (!isObj(v) || !isStr(v.id) || !isStr(v.name)) return null
  return {
    id: v.id,
    name: v.name,
    color: isStr(v.color) ? v.color : '#64748b',
    appendProjectNameToText: v.appendProjectNameToText === true,
    sortIndex: isInt(v.sortIndex) ? v.sortIndex : 0
  }
}

function readSub(v: unknown): SubPosition | null {
  if (!isObj(v) || !isStr(v.id) || !isStr(v.name) || !isStr(v.ending)) return null
  return { id: v.id, name: v.name, ending: v.ending }
}

function readProject(v: unknown): Project | null {
  if (!isObj(v) || !isStr(v.id) || !isStr(v.name) || !isStr(v.categoryId)) return null
  if (!optStr(v.code) || !optStr(v.color) || !optStr(v.notes)) return null
  const subs = v.subPositions === undefined ? [] : all(v.subPositions, readSub)
  if (subs === null) return null
  const p: Project = {
    id: v.id,
    name: v.name,
    code: isStr(v.code) ? v.code : '',
    categoryId: v.categoryId,
    status: v.status === 'archived' ? 'archived' : 'active',
    pinned: v.pinned === true,
    createdAt: isStr(v.createdAt) ? v.createdAt : new Date(0).toISOString()
  }
  if (isStr(v.color)) p.color = v.color
  if (isStr(v.notes)) p.notes = v.notes
  if (subs.length > 0) p.subPositions = subs
  return p
}

export function readProjectsDoc(v: unknown): ProjectsDoc | null {
  if (!isObj(v)) return null
  const categories = all(v.categories, readCategory)
  const projects = all(v.projects, readProject)
  return categories && projects ? { categories, projects } : null
}

function readAllocation(v: unknown): Allocation | null {
  if (!isObj(v) || !isStr(v.projectId) || !isInt(v.hc)) return null
  if (!optStr(v.subPositionId) || !optStr(v.note)) return null
  return v as unknown as Allocation
}

function readDay(date: string, v: unknown): DayEntry | null {
  if (!isObj(v) || v.date !== date || !Array.isArray(v.intervals)) return null
  if (all(v.allocations, readAllocation) === null) return null
  for (const i of v.intervals) {
    if (!isObj(i) || !isInt(i.start) || !(i.end === null || isInt(i.end)) || !isStr(i.kind))
      return null
  }
  if (v.workedOverrideHc !== undefined && !isInt(v.workedOverrideHc)) return null
  if (v.absence !== undefined && (!isObj(v.absence) || !isStr(v.absence.type))) return null
  return v as unknown as DayEntry
}

function readDays(v: unknown): Record<string, YearDays> | null {
  if (!isObj(v)) return null
  for (const [year, days] of Object.entries(v)) {
    if (!/^\d{4}$/.test(year) || !isObj(days)) return null
    for (const [date, day] of Object.entries(days)) {
      if (!isDate(date) || !date.startsWith(year) || readDay(date, day) === null) return null
    }
  }
  return v as Record<string, YearDays>
}

function readWeeks(v: unknown): WeekAllocationsDoc | null {
  if (!isObj(v)) return null
  for (const [date, rows] of Object.entries(v)) {
    if (!isDate(date) || all(rows, readAllocation) === null) return null
  }
  return v as WeekAllocationsDoc
}

function readItem(v: unknown): BookedItem | null {
  if (!isObj(v) || !isDate(v.date) || !isStr(v.projectId) || !isInt(v.hc)) return null
  return optStr(v.subPositionId) ? (v as unknown as BookedItem) : null
}

function readLine(v: unknown): BookingLine | null {
  if (!isObj(v) || !isStr(v.projectId) || !isInt(v.hc)) return null
  return optStr(v.subPositionId) ? (v as unknown as BookingLine) : null
}

function readRecord(v: unknown): BookingRecord | null {
  if (!isObj(v) || !isStr(v.id) || !isDate(v.from) || !isDate(v.to)) return null
  if (!optStr(v.documentNo) || !optStr(v.periodLabel) || !optStr(v.createdAt)) return null
  if (v.corrects !== undefined && all(v.corrects, (c) => (isStr(c) ? c : null)) === null)
    return null
  const items = all(v.items, readItem)
  const lines = v.lines === undefined ? [] : all(v.lines, readLine)
  if (!items || !lines) return null
  return {
    ...(v as unknown as BookingRecord),
    createdAt: isStr(v.createdAt) ? v.createdAt : new Date(0).toISOString(),
    periodLabel: isStr(v.periodLabel) ? v.periodLabel : '',
    items,
    lines
  }
}

/** Every project (and sub-position) the hours / items refer to is in `projects`. */
function refsKnown(
  projects: ProjectsDoc,
  rows: readonly { projectId: string; subPositionId?: string }[]
): boolean {
  const byId = new Map(projects.projects.map((p) => [p.id, p]))
  return rows.every((r) => {
    const p = byId.get(r.projectId)
    if (!p) return false
    return (
      r.subPositionId === undefined || (p.subPositions ?? []).some((s) => s.id === r.subPositionId)
    )
  })
}

export function readTimesContent(v: unknown): TimesContent | null {
  if (!isObj(v)) return null
  const days = readDays(v.days)
  const weekAllocations = readWeeks(v.weekAllocations ?? {})
  const projects = readProjectsDoc(v.projects)
  if (!days || !weekAllocations || !projects) return null
  const rows = [
    ...Object.values(days).flatMap((y) => Object.values(y).flatMap((d) => d.allocations)),
    ...Object.values(weekAllocations).flat()
  ]
  return refsKnown(projects, rows) ? { days, weekAllocations, projects } : null
}

export function readBookingsContent(v: unknown): BookingsContent | null {
  if (!isObj(v)) return null
  const records = all(v.records, readRecord)
  const projects = readProjectsDoc(v.projects)
  if (!records || !projects) return null
  const rows = records.flatMap((r) => [...r.items, ...r.lines])
  return refsKnown(projects, rows) ? { records, projects } : null
}
