/**
 * Importing an area file. By default it adds: new items are added, items with
 * the same identity are updated, nothing is deleted. With `replace` ("delete
 * everything in this area first") the area afterwards holds exactly the file:
 *  - projects: projects not in the file are deleted with their hours and
 *    booking items (like deleting them); matched ones keep their id, so their
 *    hours stay. Categories become the file's.
 *  - times: all days and Whole week hours are replaced by the file's.
 *  - bookings: all booking records are replaced by the file's.
 * Identity: days by date, Whole week rows by their week start, booking
 * records by id, else by period + document number; projects see projectMerge.ts.
 * A times / bookings file adds the projects it refers to when they are missing.
 * Pure: returns the new data and a preview of what happens.
 */
import { cleanDocumentNo } from '../booking/documentNo'
import type {
  Allocation,
  AppData,
  BookedItem,
  BookingLine,
  BookingRecord,
  YearDays
} from '../types'
import { newId } from '../util/id'
import { sameJson } from '../util/sameJson'
import { mergeProjects, subKey, type ProjectMerge } from './projectMerge'
import { isEmptyDayEntry, projectImpact, withoutProjectRefs } from './remove'
import type { AreaFile, ImportCounts, ImportPreview, ProjectChoices } from './types'

export interface AreaImport {
  data: AppData
  preview: ImportPreview
}

const counts = (): ImportCounts => ({ added: 0, updated: 0, unchanged: 0, removed: 0 })

function remapRef<T extends { projectId: string; subPositionId?: string }>(
  row: T,
  m: ProjectMerge
): T {
  const projectId = m.projectIds.get(row.projectId) ?? row.projectId
  if (row.subPositionId === undefined) return { ...row, projectId }
  const subPositionId = m.subIds.get(subKey(row.projectId, row.subPositionId)) ?? row.subPositionId
  return { ...row, projectId, subPositionId }
}

const remapRows = (rows: readonly Allocation[], m: ProjectMerge): Allocation[] =>
  rows.map((a) => remapRef(a, m))

function importProjects(
  data: AppData,
  file: AreaFile & { area: 'projects' },
  replace: boolean,
  choices: ProjectChoices
): AreaImport {
  const m = mergeProjects(data.projects, file.content, 'update', choices)
  const projects = { added: m.added, updated: m.updated, unchanged: m.unchanged, removed: 0 }
  const preview: ImportPreview = {
    area: 'projects',
    replace,
    ambiguous: m.ambiguous,
    projects,
    categoriesAdded: m.categoriesAdded
  }
  if (!replace) return { data: { ...data, projects: m.doc }, preview }
  const fromFile = new Set(m.projectIds.values())
  const gone = new Set(m.doc.projects.filter((p) => !fromFile.has(p.id)).map((p) => p.id))
  projects.removed = gone.size
  preview.removedImpact = projectImpact(data, gone)
  const fileCategories = new Set(m.categoryIds.values())
  const categories = m.doc.categories.filter((c) => fileCategories.has(c.id))
  return {
    data: {
      ...withoutProjectRefs(data, gone),
      projects: {
        categories: categories.length > 0 ? categories : m.doc.categories,
        projects: m.doc.projects.filter((p) => !gone.has(p.id))
      }
    },
    preview
  }
}

function importTimes(
  data: AppData,
  file: AreaFile & { area: 'times' },
  replace: boolean,
  choices: ProjectChoices
): AreaImport {
  const m = mergeProjects(data.projects, file.content.projects, 'addMissing', choices)
  const days = counts()
  const weeks = counts()
  const next: Record<string, YearDays> = replace ? {} : { ...data.days }
  const seen = new Set<string>()
  for (const [year, yearDays] of Object.entries(file.content.days)) {
    for (const [date, day] of Object.entries(yearDays)) {
      const entry = { ...day, allocations: remapRows(day.allocations, m) }
      if (isEmptyDayEntry(entry)) continue
      seen.add(date)
      const before = data.days[year]?.[date]
      if (!before) days.added++
      else if (sameJson(before, entry)) days.unchanged++
      else days.updated++
      next[year] = { ...(next[year] ?? {}), [date]: entry }
    }
  }
  const weekAllocations = replace ? {} : { ...data.weekAllocations }
  for (const [start, rows] of Object.entries(file.content.weekAllocations)) {
    if (rows.length === 0) continue
    const mapped = remapRows(rows, m)
    const before = data.weekAllocations[start]
    if (!before) weeks.added++
    else if (sameJson(before, mapped)) weeks.unchanged++
    else weeks.updated++
    weekAllocations[start] = mapped
  }
  if (replace) {
    for (const yearDays of Object.values(data.days))
      for (const date of Object.keys(yearDays)) if (!seen.has(date)) days.removed++
    for (const start of Object.keys(data.weekAllocations))
      if (!(start in file.content.weekAllocations)) weeks.removed++
  }
  return {
    data: { ...data, projects: m.doc, days: next, weekAllocations },
    preview: {
      area: 'times',
      replace,
      ambiguous: m.ambiguous,
      projects: { added: m.added, updated: m.updated, unchanged: m.unchanged, removed: 0 },
      categoriesAdded: m.categoriesAdded,
      days,
      weeks
    }
  }
}

/** Same booking in SAP: same period and the same document number(s). */
const docKey = (r: BookingRecord): string | null => {
  const no = cleanDocumentNo(r.documentNo)
  return no ? `${r.from}|${r.to}|${no}` : null
}

function importBookings(
  data: AppData,
  file: AreaFile & { area: 'bookings' },
  replace: boolean,
  choices: ProjectChoices
): AreaImport {
  const m = mergeProjects(data.projects, file.content.projects, 'addMissing', choices)
  const records = counts()
  const local = data.bookings.records
  const free = [...local]
  // Ids in use afterwards: with replace only the file's records remain.
  const taken = new Set(replace ? [] : local.map((r) => r.id))
  const ids = new Map<string, string>()
  const matched = new Map<string, BookingRecord>()
  const placed: { record: BookingRecord; before?: BookingRecord }[] = []
  for (const r of file.content.records) {
    const mapped: BookingRecord = {
      ...r,
      items: r.items.map((i): BookedItem => remapRef(i, m)),
      lines: r.lines.map((l): BookingLine => remapRef(l, m))
    }
    const key = docKey(r)
    const hit =
      free.find((l) => l.id === r.id) ?? (key ? free.find((l) => docKey(l) === key) : undefined)
    let id: string
    if (hit) {
      free.splice(free.indexOf(hit), 1)
      id = hit.id
    } else id = taken.has(r.id) ? newId('bkg') : r.id
    taken.add(id)
    ids.set(r.id, id)
    const record = { ...mapped, id }
    if (hit) matched.set(hit.id, record)
    placed.push({ record, before: hit })
  }
  // A correction's links name the file's ids; here they may be others.
  const relink = (r: BookingRecord): BookingRecord =>
    r.corrects ? { ...r, corrects: r.corrects.map((id) => ids.get(id) ?? id) } : r
  const final = new Map<string, BookingRecord>()
  for (const { record, before } of placed) {
    const linked = relink(record)
    if (!before) records.added++
    else if (sameJson(linked, before)) {
      records.unchanged++
      final.set(record.id, before)
      continue
    } else records.updated++
    final.set(record.id, linked)
  }
  let result: BookingRecord[]
  if (replace) {
    records.removed = free.length
    result = placed.map(({ record }) => final.get(record.id) ?? record)
  } else {
    const addedOnes = placed
      .filter((p) => !p.before)
      .map(({ record }) => final.get(record.id) ?? record)
    result = [...local.map((l) => (matched.has(l.id) ? (final.get(l.id) ?? l) : l)), ...addedOnes]
  }
  return {
    data: { ...data, projects: m.doc, bookings: { records: result } },
    preview: {
      area: 'bookings',
      replace,
      ambiguous: m.ambiguous,
      projects: { added: m.added, updated: m.updated, unchanged: m.unchanged, removed: 0 },
      categoriesAdded: m.categoriesAdded,
      records
    }
  }
}

/** `choices`: the user's answers for file projects on a shared receiver (`ProjectChoices`). */
export function planAreaImport(
  data: AppData,
  file: AreaFile,
  replace: boolean,
  choices: ProjectChoices = {}
): AreaImport {
  switch (file.area) {
    case 'projects':
      return importProjects(data, file, replace, choices)
    case 'times':
      return importTimes(data, file, replace, choices)
    case 'bookings':
      return importBookings(data, file, replace, choices)
  }
}
