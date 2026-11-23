import type {
  Allocation,
  AppData,
  BookingsDoc,
  Project,
  ProjectsDoc,
  SubPosition,
  SubPositionTemplate,
  WeekAllocationsDoc,
  YearDays
} from '../types'
import { targetKey, type TargetRef } from './targets'
import { allDefaultTemplates, normalizeSubPositionSettings } from './subPositionKinds'

/**
 * Data format 1 -> 2: before sub-positions existed, a project booked on a
 * sub-position held the full receiver as its code ("AF100001.3.00.07").
 * Such projects become project "AF100001" + a sub-position ".3.00.07";
 * every hour, booking and note moves along. Rules (docs/history/data-storage.md):
 *  - receivers "AF<digits>.<ending>" (an "M" before it counts too) are
 *    grouped by their number (with or without the M);
 *  - the group's project is a project holding just the number, if one exists,
 *    else the first converted project in the list (it keeps its id, name,
 *    colour and category; its code becomes the number as written);
 *  - every other project of the group is merged into it and removed (pinned
 *    and active if any of them was; notes appended; the earliest createdAt);
 *  - one sub-position per ending (projects with the same full receiver share
 *    it), named like the default sub-position with that ending, else like the
 *    old project; its id is derived from the old project id, so running the
 *    conversion again on half-written files gives the same result;
 *  - rows of the same day / week that now point to the same target are
 *    merged into one (hours summed, notes joined).
 * Pure: the caller reads and writes the files.
 */

export interface SubPositionDocs {
  projects: ProjectsDoc
  days: Record<string, YearDays>
  weekAllocations: WeekAllocationsDoc
  bookings: BookingsDoc
}

export interface ConvertedProject {
  /** The project that held the full receiver. */
  fromProjectId: string
  fromCode: string
  into: Required<TargetRef>
}

export interface SubPositionConversion {
  docs: SubPositionDocs
  /** Empty = nothing to convert (docs are the same objects). */
  converted: ConvertedProject[]
  /** Which parts changed (to write only those files). */
  changed: { projects: boolean; years: string[]; weekAllocations: boolean; bookings: boolean }
}

const FULL_RE = /^(M?AF\d+)(\.\S+)$/i
const BARE_RE = /^M?AF\d+$/i

/** The group a receiver belongs to: its number, upper case, without a leading M. */
function groupOf(number: string): string {
  const n = number.toUpperCase()
  return n.startsWith('M') ? n.slice(1) : n
}

interface Plan {
  /** old project id -> new target */
  moves: Map<string, Required<TargetRef>>
  projects: Project[]
  converted: ConvertedProject[]
}

function planProjects(list: readonly Project[], templates: readonly SubPositionTemplate[]): Plan {
  const groups = new Map<string, { number: string; members: Project[] }>()
  for (const p of list) {
    const m = FULL_RE.exec(p.code.trim())
    if (!m) continue
    const key = groupOf(m[1])
    const g = groups.get(key) ?? { number: m[1], members: [] }
    g.members.push(p)
    groups.set(key, g)
  }
  const plan: Plan = { moves: new Map(), projects: [...list], converted: [] }
  if (groups.size === 0) return plan

  const removed = new Set<string>()
  const replaced = new Map<string, Project>()
  for (const [key, g] of groups) {
    const bare = list.find((p) => BARE_RE.test(p.code.trim()) && groupOf(p.code.trim()) === key)
    const head = bare ?? g.members[0]
    const target: Project = { ...head, code: bare ? head.code : g.number }
    const subs: SubPosition[] = [...(head.subPositions ?? [])]
    for (const p of g.members) {
      const ending = FULL_RE.exec(p.code.trim())![2]
      let sub = subs.find((s) => s.ending.toUpperCase() === ending.toUpperCase())
      if (!sub) {
        const template = templates.find((t) => t.ending.toUpperCase() === ending.toUpperCase())
        sub = { id: `sub-${p.id}`, name: template?.name ?? p.name, ending }
        subs.push(sub)
      }
      const into = { projectId: target.id, subPositionId: sub.id }
      plan.moves.set(p.id, into)
      plan.converted.push({ fromProjectId: p.id, fromCode: p.code, into })
      if (p.id === target.id) continue
      removed.add(p.id)
      if (p.pinned) target.pinned = true
      if (p.status === 'active') target.status = 'active'
      if (p.createdAt < target.createdAt) target.createdAt = p.createdAt
      const notes = p.notes?.trim()
      if (notes && !(target.notes ?? '').includes(notes)) {
        target.notes = target.notes ? `${target.notes}\n${notes}` : notes
      }
    }
    target.subPositions = subs
    replaced.set(target.id, target)
  }
  plan.projects = list.filter((p) => !removed.has(p.id)).map((p) => replaced.get(p.id) ?? p)
  return plan
}

/** Rewrites a list's rows; rows that meet on one target are merged. Same array when unchanged. */
function moveAllocations(
  list: Allocation[],
  moves: ReadonlyMap<string, Required<TargetRef>>
): Allocation[] {
  if (!list.some((a) => !a.subPositionId && moves.has(a.projectId))) return list
  const out: Allocation[] = []
  const at = new Map<string, number>()
  for (const a of list) {
    const into = !a.subPositionId ? moves.get(a.projectId) : undefined
    const row: Allocation = into ? { ...a, ...into } : a
    const key = targetKey(row)
    const i = at.get(key)
    if (i === undefined) {
      at.set(key, out.length)
      out.push(row)
      continue
    }
    const prev = out[i]
    const notes = [prev.note, row.note].filter((n): n is string => !!n)
    const merged: Allocation = { ...prev, hc: prev.hc + row.hc }
    if (notes.length > 0) merged.note = [...new Set(notes)].join('; ')
    out[i] = merged
  }
  return out
}

export function convertSubPositionCodes(
  docs: SubPositionDocs,
  templates: readonly SubPositionTemplate[] = []
): SubPositionConversion {
  const plan = planProjects(docs.projects.projects, templates)
  const changed = {
    projects: false,
    years: [] as string[],
    weekAllocations: false,
    bookings: false
  }
  if (plan.converted.length === 0) return { docs, converted: [], changed }
  const { moves } = plan

  const days: Record<string, YearDays> = {}
  for (const [year, yearDays] of Object.entries(docs.days)) {
    let next: YearDays | null = null
    for (const [date, entry] of Object.entries(yearDays)) {
      if (!entry.allocations) continue
      const allocations = moveAllocations(entry.allocations, moves)
      if (allocations === entry.allocations) continue
      next ??= { ...yearDays }
      next[date] = { ...entry, allocations }
    }
    days[year] = next ?? yearDays
    if (next) changed.years.push(year)
  }

  let weekAllocations = docs.weekAllocations
  for (const [start, list] of Object.entries(docs.weekAllocations)) {
    const moved = moveAllocations(list, moves)
    if (moved === list) continue
    if (weekAllocations === docs.weekAllocations) weekAllocations = { ...weekAllocations }
    weekAllocations[start] = moved
  }
  changed.weekAllocations = weekAllocations !== docs.weekAllocations

  const moveRef = <T extends TargetRef>(x: T): T => {
    const into = !x.subPositionId ? moves.get(x.projectId) : undefined
    return into ? { ...x, ...into } : x
  }
  const records = docs.bookings.records.map((r) => {
    const items = r.items.map(moveRef)
    const lines = r.lines.map(moveRef)
    const same = items.every((x, i) => x === r.items[i]) && lines.every((x, i) => x === r.lines[i])
    return same ? r : { ...r, items, lines }
  })
  changed.bookings = records.some((r, i) => r !== docs.bookings.records[i])
  changed.projects = true

  return {
    docs: {
      projects: { ...docs.projects, projects: plan.projects },
      days,
      weekAllocations,
      bookings: changed.bookings ? { ...docs.bookings, records } : docs.bookings
    },
    converted: plan.converted,
    changed
  }
}

/**
 * Loaded data of format 1 brought to format 2 (an imported backup file, the
 * browser preview's stored data). The data folder itself is converted file
 * by file in main (src/main/storage/migrateSubPositions.ts).
 */
export function migrateDataToSubPositions(data: AppData): AppData {
  const templates = allDefaultTemplates(normalizeSubPositionSettings(data.settings.subPositions))
  const { docs } = convertSubPositionCodes(data, templates)
  return { ...data, ...docs }
}
