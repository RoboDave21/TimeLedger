/**
 * Writing and reading the file of one area ("TimeLedger-Projekte-2026-11-26.json"):
 * { app: 'TimeLedger', area, appVersion, formatVersion, exportedAt, content }.
 * A times or bookings file carries the projects its hours refer to, so it can
 * be imported into a TimeLedger that does not know them yet.
 */
import { problemOf } from '../dataCheck'
import { DATA_FORMAT_VERSION, type AppData, type IsoDate, type ProjectsDoc } from '../types'
import { readBookingsContent, readProjectsDoc, readTimesContent } from './readContent'
import {
  AREA_KINDS,
  type AreaContents,
  type AreaFile,
  type AreaFileSummary,
  type AreaKind,
  type ParsedAreaFile
} from './types'

/** Only the projects (and their categories) whose ids are in `ids`. */
export function projectsFor(doc: ProjectsDoc, ids: ReadonlySet<string>): ProjectsDoc {
  const projects = doc.projects.filter((p) => ids.has(p.id))
  const categoryIds = new Set(projects.map((p) => p.categoryId))
  return { categories: doc.categories.filter((c) => categoryIds.has(c.id)), projects }
}

/** What an area of `data` holds, ready to be written. */
export function areaContent<K extends AreaKind>(data: AppData, area: K): AreaContents[K] {
  const contents = {
    projects: () => data.projects,
    times: () => {
      const ids = new Set<string>()
      for (const year of Object.values(data.days))
        for (const day of Object.values(year)) for (const a of day.allocations) ids.add(a.projectId)
      for (const rows of Object.values(data.weekAllocations))
        for (const a of rows) ids.add(a.projectId)
      return {
        days: data.days,
        weekAllocations: data.weekAllocations,
        projects: projectsFor(data.projects, ids)
      }
    },
    bookings: () => {
      const ids = new Set<string>()
      for (const r of data.bookings.records) {
        for (const i of r.items) ids.add(i.projectId)
        for (const l of r.lines) ids.add(l.projectId)
      }
      return { records: data.bookings.records, projects: projectsFor(data.projects, ids) }
    }
  }
  return contents[area]() as AreaContents[K]
}

export function buildAreaFile(
  data: AppData,
  area: AreaKind,
  appVersion: string,
  now: Date = new Date()
): AreaFile {
  return {
    app: 'TimeLedger',
    area,
    appVersion,
    formatVersion: DATA_FORMAT_VERSION,
    exportedAt: now.toISOString(),
    content: areaContent(data, area)
  } as AreaFile
}

/** The file's text: readable JSON, one value per line. */
export function areaFileText(file: AreaFile): string {
  return JSON.stringify(file, null, 2) + '\n'
}

/** "TimeLedger-Projekte-2026-11-26.json"; `areaWord` comes translated from the UI. */
export function areaFileName(areaWord: string, today: IsoDate): string {
  return `TimeLedger-${areaWord.replace(/[\s/\\:*?"<>|]+/g, '-')}-${today}.json`
}

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

/**
 * Reads the text of a picked file for the area `expected`. Never throws: a
 * wrong file comes back as an error code the UI translates.
 */
export function parseAreaFile(text: string, expected: AreaKind): ParsedAreaFile {
  let value: unknown
  try {
    value = JSON.parse(text.replace(/^﻿/, ''))
  } catch {
    // A cut-off file of ours still names TimeLedger near the start.
    return { ok: false, error: /"app"\s*:\s*"TimeLedger"/.test(text) ? 'damaged' : 'notTimeLedger' }
  }
  if (!isObj(value) || value.app !== 'TimeLedger') return { ok: false, error: 'notTimeLedger' }
  if (value.area === undefined) {
    return { ok: false, error: isObj(value.data) ? 'fullBackup' : 'notTimeLedger' }
  }
  const version = value.formatVersion
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 2) {
    return { ok: false, error: 'damaged' }
  }
  if (version > DATA_FORMAT_VERSION) return { ok: false, error: 'newerVersion' }
  const area = AREA_KINDS.find((k) => k === value.area)
  if (!area) return { ok: false, error: 'damaged' }
  if (area !== expected) return { ok: false, error: 'otherArea', area }
  const readers = {
    projects: (v: unknown) => readProjectsDoc(v, ['content']),
    times: readTimesContent,
    bookings: readBookingsContent
  }
  let content: unknown
  // The whole file or nothing: the first problem names its place.
  const place = problemOf(() => {
    content = readers[area](value.content)
  })
  if (place !== null) return { ok: false, error: 'damaged', place }
  return {
    ok: true,
    file: {
      app: 'TimeLedger',
      area,
      appVersion: typeof value.appVersion === 'string' ? value.appVersion : '',
      formatVersion: version,
      exportedAt: typeof value.exportedAt === 'string' ? value.exportedAt : '',
      content
    } as AreaFile
  }
}

/** How much a file holds (projects carried along included). */
export function summarizeAreaFile(file: AreaFile): AreaFileSummary {
  const s: AreaFileSummary = {
    projects: 0,
    categories: 0,
    days: 0,
    firstDate: null,
    lastDate: null,
    weeks: 0,
    records: 0
  }
  const see = (date: IsoDate) => {
    if (s.firstDate === null || date < s.firstDate) s.firstDate = date
    if (s.lastDate === null || date > s.lastDate) s.lastDate = date
  }
  if (file.area === 'projects') {
    s.projects = file.content.projects.length
    s.categories = file.content.categories.length
    return s
  }
  s.projects = file.content.projects.projects.length
  if (file.area === 'times') {
    for (const year of Object.values(file.content.days))
      for (const date of Object.keys(year)) {
        s.days++
        see(date)
      }
    s.weeks = Object.keys(file.content.weekAllocations).length
  } else {
    s.records = file.content.records.length
    for (const r of file.content.records) {
      see(r.from)
      see(r.to)
    }
  }
  return s
}
