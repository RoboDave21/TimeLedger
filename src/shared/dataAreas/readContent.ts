/**
 * Reading an area file's content. The content is first checked with the
 * shared data check (@shared/dataCheck: types, real dates, whole non-negative
 * hours, interval kinds and times, absence types, colours only "#hex"), then
 * clean objects are built from it. A file written by TimeLedger always
 * passes; anything else throws a DataCheckError naming the place, so the file
 * is refused as a whole and never half-imported.
 */
import {
  checkAllDays,
  checkBookingRecord,
  checkProjectsDoc,
  checkWeekAllocations,
  DataCheckError,
  type Place
} from '../dataCheck'
import type {
  Allocation,
  BookingRecord,
  Category,
  DayEntry,
  Project,
  ProjectsDoc,
  TimeInterval,
  WeekAllocationsDoc,
  YearDays
} from '../types'
import type { BookingsContent, TimesContent } from './types'

type Obj = Record<string, unknown>

const isStr = (v: unknown): v is string => typeof v === 'string'
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)

function category(v: Obj): Category {
  return {
    id: v.id as string,
    name: v.name as string,
    color: isStr(v.color) ? v.color : '#64748b',
    appendProjectNameToText: v.appendProjectNameToText === true,
    sortIndex: typeof v.sortIndex === 'number' ? v.sortIndex : 0
  }
}

function project(v: Obj): Project {
  const p: Project = {
    id: v.id as string,
    name: v.name as string,
    code: isStr(v.code) ? v.code : '',
    categoryId: v.categoryId as string,
    status: v.status === 'archived' ? 'archived' : 'active',
    pinned: v.pinned === true,
    createdAt: isStr(v.createdAt) ? v.createdAt : new Date(0).toISOString()
  }
  if (isStr(v.color)) p.color = v.color
  if (isStr(v.notes)) p.notes = v.notes
  const subs = (v.subPositions as Obj[] | undefined) ?? []
  if (subs.length > 0)
    p.subPositions = subs.map((s) => ({
      id: s.id as string,
      name: s.name as string,
      ending: s.ending as string
    }))
  const spellings = (v.spellings as Obj[] | undefined) ?? []
  if (spellings.length > 0)
    p.spellings = spellings.map((s) => ({
      code: s.code as string,
      ...(isStr(s.from) ? { from: s.from } : {})
    }))
  return p
}

/** Throws a DataCheckError when `v` is not a projects document. */
export function readProjectsDoc(v: unknown, place: Place = ['projects']): ProjectsDoc {
  checkProjectsDoc(v, place)
  const doc = v as Obj
  return {
    categories: (doc.categories as Obj[]).map(category),
    projects: (doc.projects as Obj[]).map(project)
  }
}

function allocation(v: Obj): Allocation {
  const a: Allocation = { projectId: v.projectId as string, hc: v.hc as number }
  if (isStr(v.subPositionId)) a.subPositionId = v.subPositionId
  if (isStr(v.note)) a.note = v.note
  return a
}

function interval(v: Obj): TimeInterval {
  const i: TimeInterval = {
    start: v.start as number,
    end: v.end as number | null,
    kind: v.kind as TimeInterval['kind']
  }
  if (isStr(v.note)) i.note = v.note
  return i
}

/** Only the fields a day has; anything else in the file is left out. */
function day(v: Obj): DayEntry {
  const d: DayEntry = {
    date: v.date as string,
    intervals: (v.intervals as Obj[]).map(interval),
    allocations: (v.allocations as Obj[]).map(allocation)
  }
  if (isObj(v.absence)) {
    d.absence = { type: v.absence.type as NonNullable<DayEntry['absence']>['type'] }
    if (typeof v.absence.hc === 'number') d.absence.hc = v.absence.hc
  }
  if (typeof v.workedOverrideHc === 'number') d.workedOverrideHc = v.workedOverrideHc
  if (isStr(v.workedOverrideSource))
    d.workedOverrideSource = v.workedOverrideSource as DayEntry['workedOverrideSource']
  if (typeof v.workedOverrideCoreTimeHc === 'number')
    d.workedOverrideCoreTimeHc = v.workedOverrideCoreTimeHc
  // Checked by checkAllDays: only known rules with 'all' or whole minutes.
  if (isObj(v.manualCredit)) d.manualCredit = { ...v.manualCredit } as DayEntry['manualCredit']
  if (isStr(v.note)) d.note = v.note
  return d
}

function readDays(v: unknown): Record<string, YearDays> {
  checkAllDays(v, ['days'])
  const out: Record<string, YearDays> = {}
  for (const [year, days] of Object.entries(v as Record<string, Obj>)) {
    out[year] = {}
    for (const [date, d] of Object.entries(days)) out[year][date] = day(d as Obj)
  }
  return out
}

function readWeeks(v: unknown): WeekAllocationsDoc {
  checkWeekAllocations(v, ['weekAllocations'])
  const out: WeekAllocationsDoc = {}
  for (const [date, rows] of Object.entries(v as Record<string, Obj[]>))
    out[date] = rows.map(allocation)
  return out
}

function record(v: Obj): BookingRecord {
  const r: BookingRecord = {
    ...(v as unknown as BookingRecord),
    createdAt: isStr(v.createdAt) ? v.createdAt : new Date(0).toISOString(),
    periodLabel: isStr(v.periodLabel) ? v.periodLabel : '',
    items: (v.items as BookingRecord['items']).map((i) => ({ ...i })),
    lines: ((v.lines as BookingRecord['lines'] | undefined) ?? []).map((l) => ({ ...l }))
  }
  return r
}

/** Every project (and sub-position) the hours / items refer to is in `projects`. */
function checkRefs(
  projects: ProjectsDoc,
  rows: readonly { projectId: string; subPositionId?: string }[]
): void {
  const byId = new Map(projects.projects.map((p) => [p.id, p]))
  for (const r of rows) {
    const p = byId.get(r.projectId)
    if (!p) throw new DataCheckError(['projects', r.projectId].join(' › '))
    if (r.subPositionId !== undefined && !(p.subPositions ?? []).some((s) => s.id === r.subPositionId))
      throw new DataCheckError(['projects', r.projectId, r.subPositionId].join(' › '))
  }
}

export function readTimesContent(v: unknown): TimesContent {
  if (!isObj(v)) throw new DataCheckError('content')
  const days = readDays(v.days)
  const weekAllocations = readWeeks(v.weekAllocations ?? {})
  const projects = readProjectsDoc(v.projects)
  checkRefs(projects, [
    ...Object.values(days).flatMap((y) => Object.values(y).flatMap((d) => d.allocations)),
    ...Object.values(weekAllocations).flat()
  ])
  return { days, weekAllocations, projects }
}

export function readBookingsContent(v: unknown): BookingsContent {
  if (!isObj(v)) throw new DataCheckError('content')
  if (!Array.isArray(v.records)) throw new DataCheckError('records')
  v.records.forEach((r, n) => checkBookingRecord(r, ['records', String(n + 1)]))
  const records = (v.records as Obj[]).map(record)
  const projects = readProjectsDoc(v.projects)
  checkRefs(
    projects,
    records.flatMap((r) => [...r.items, ...r.lines])
  )
  return { records, projects }
}
