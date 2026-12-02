import {
  mergeProjects,
  planMerge,
  splitTargetKey,
  targetKey,
  type MergeChoices
} from '@shared/projects'
import { commit } from '../history'
import { getData } from '../store'

/**
 * Merging two projects that are one SAP project in two spellings (AG100123
 * / MAG100123) into one, as one undo step. Pure logic and rules:
 * @shared/projects mergeProjects.ts. Screens that keep project ids of their
 * own for the session (rows added by hand in the Timesheet, the Insights
 * panel) listen with `onProjectsMerged` and move them to the kept project.
 */

export interface ProjectsMerged {
  /** The project that stays. */
  keptId: string
  /** The project that was merged into it and is gone. */
  removedId: string
  /** The removed project's sub-position ids -> the kept project's. */
  subIds: ReadonlyMap<string, string>
}

type Listener = (merged: ProjectsMerged) => void
const listeners = new Set<Listener>()

/** A target key ("prj" or "prj/sub") after a merge: the removed project's become the kept one's. */
export function keyAfterMerge(key: string, merged: ProjectsMerged): string {
  const ref = splitTargetKey(key)
  if (ref.projectId !== merged.removedId) return key
  const sub = ref.subPositionId && (merged.subIds.get(ref.subPositionId) ?? ref.subPositionId)
  return targetKey({ projectId: merged.keptId, ...(sub ? { subPositionId: sub } : {}) })
}

/** A list of target keys after a merge (each once); the same list when nothing changes. */
export function keysAfterMerge(keys: readonly string[], merged: ProjectsMerged): string[] {
  if (!keys.some((k) => splitTargetKey(k).projectId === merged.removedId)) return keys as string[]
  return [...new Set(keys.map((k) => keyAfterMerge(k, merged)))]
}

/** Lists of target keys by some key (a week, a month) after a merge. */
export function keyListsAfterMerge(
  lists: Record<string, string[]>,
  merged: ProjectsMerged
): Record<string, string[]> {
  return Object.fromEntries(
    Object.entries(lists).map(([at, keys]) => [at, keysAfterMerge(keys, merged)])
  )
}

/** Called after every merge; returns the function that stops listening. */
export function onProjectsMerged(listener: Listener): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/**
 * Merges the two projects (ids, either order) with the owner's choices.
 * Returns the kept project's id, or null when one of them no longer exists.
 */
export function mergeProjectPair(aId: string, bId: string, choices: MergeChoices): string | null {
  const projects = getData().projects.projects
  const a = projects.find((p) => p.id === aId)
  const b = projects.find((p) => p.id === bId)
  if (!a || !b || a.id === b.id) return null
  let merged: ProjectsMerged | null = null
  commit('mergeProjects', (data) => {
    const result = mergeProjects(data, planMerge(data, a, b), choices)
    merged = { keptId: result.keptId, removedId: result.removedId, subIds: result.subIds }
    return result.data
  })
  if (!merged) return null
  for (const listener of listeners) listener(merged)
  return (merged as ProjectsMerged).keptId
}
