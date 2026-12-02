import type { AppData, Hc, Project, YearDays } from '../types'
import { mergedSpellings, projectActivity, type MergedSpellings } from './mergeSpellings'
import { pairInOrder } from './mergePairs'
import { joinSubPositions, mergeRetarget, retargetAllocations, retargetRecord } from './mergeTargets'
import { joinNotes } from './rowSwap'
import { withStoredSpellings } from './spellings'

/**
 * Merging two projects that are one SAP project in two spellings (AG100123 /
 * MAG100123, mergePairs.ts) into one. The project with the newer spelling
 * (the "M") is kept - its id and receiver - and takes from the other:
 *  - its day hours and week-level hours ("Whole week"), added up where both
 *    have hours in one cell (notes kept on two lines);
 *  - its SAP booking records (what counts as booked moves along, the lines
 *    keep the receiver they were copied with);
 *  - its sub-positions (joined by ending, mergeTargets.ts);
 *  - active / pinned if either is, the earlier creation date;
 *  - the spellings, derived from the months each was used (mergeSpellings.ts).
 * Name, category, colour and note are the owner's choice per field (the
 * note can also be both, joined). The other project is then removed.
 * Pure: the caller commits the result as one undo step.
 */

/** Which project each field is taken from (a project id); the note also 'both'. */
export interface MergeChoices {
  name: string
  categoryId: string
  color: string
  notes: string | 'both'
}

export interface MergePlan {
  older: Project
  newer: Project
  /** Months ("YYYY-MM") each one was used in, with their hours (mergeSpellings.ts). */
  olderMonths: Map<string, Hc>
  newerMonths: Map<string, Hc>
  spellings: MergedSpellings
}

/** What the merge of two projects would do with the spellings (for the dialog). */
export function planMerge(data: AppData, a: Project, b: Project): MergePlan {
  const [older, newer] = pairInOrder(a, b)
  const olderMonths = projectActivity(data, older.id)
  const newerMonths = projectActivity(data, newer.id)
  const spellings = mergedSpellings(older, newer, olderMonths, newerMonths)
  return { older, newer, olderMonths, newerMonths, spellings }
}

/** The merged project's fields (before its sub-positions are joined). */
function mergedProject(plan: MergePlan, choices: MergeChoices): Project {
  const { older, newer } = plan
  const from = (id: string): Project => (id === older.id ? older : newer)
  const merged: Project = {
    ...newer,
    name: from(choices.name).name,
    categoryId: from(choices.categoryId).categoryId,
    status: older.status === 'active' || newer.status === 'active' ? 'active' : 'archived',
    pinned: older.pinned || newer.pinned,
    createdAt: older.createdAt < newer.createdAt ? older.createdAt : newer.createdAt,
    spellings: plan.spellings.spellings
  }
  const color = from(choices.color).color
  if (color) merged.color = color
  else delete merged.color
  const notes =
    choices.notes === 'both' ? joinNotes(newer.notes, older.notes) : from(choices.notes).notes
  if (notes?.trim()) merged.notes = notes
  else delete merged.notes
  return withStoredSpellings(merged)
}

export interface MergeResult {
  data: AppData
  /** The project that stays (the newer spelling's). */
  keptId: string
  /** The project that was merged into it and removed. */
  removedId: string
  /** The removed project's sub-position ids -> the kept project's. */
  subIds: Map<string, string>
}

/** The data with `plan.older` merged into `plan.newer` (see above). */
export function mergeProjects(data: AppData, plan: MergePlan, choices: MergeChoices): MergeResult {
  const { older, newer } = plan
  const kept = mergedProject(plan, choices)
  const { subs, subIds } = joinSubPositions(newer.subPositions ?? [], older.subPositions ?? [])
  if (subs.length > 0) kept.subPositions = subs
  const retarget = mergeRetarget(older.id, newer.id, subIds)

  const days: Record<string, YearDays> = {}
  for (const [year, yearDays] of Object.entries(data.days)) {
    let next: YearDays | null = null
    for (const [date, entry] of Object.entries(yearDays)) {
      const allocations = retargetAllocations(entry.allocations, retarget)
      if (allocations === entry.allocations) continue
      next ??= { ...yearDays }
      next[date] = { ...entry, allocations }
    }
    days[year] = next ?? yearDays
  }
  const weekAllocations = { ...data.weekAllocations }
  for (const [start, list] of Object.entries(data.weekAllocations))
    weekAllocations[start] = retargetAllocations(list, retarget)
  const records = data.bookings.records.map((r) => retargetRecord(r, retarget))
  const projects = data.projects.projects
    .filter((p) => p.id !== older.id)
    .map((p) => (p.id === newer.id ? kept : p))

  return {
    data: {
      ...data,
      days,
      weekAllocations,
      bookings: { ...data.bookings, records },
      projects: { ...data.projects, projects }
    },
    keptId: newer.id,
    removedId: older.id,
    subIds
  }
}

const lastMonth = (months: ReadonlyMap<string, Hc>): string => [...months.keys()].sort().pop() ?? ''

/**
 * The project whose fields are preselected: the one used more recently,
 * the newer spelling when both end in the same month (or neither was used).
 */
export function preferredProject(plan: MergePlan): Project {
  return lastMonth(plan.olderMonths) > lastMonth(plan.newerMonths) ? plan.older : plan.newer
}

/** The choices to start with: every field from the preferred project, both notes. */
export function defaultMergeChoices(plan: MergePlan): MergeChoices {
  const id = preferredProject(plan).id
  return { name: id, categoryId: id, color: id, notes: 'both' }
}
