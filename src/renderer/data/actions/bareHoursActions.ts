/**
 * Hours on a project itself when it gets its first sub-positions
 * (docs/features/projects.md "Sub-positions"): the project dialog and
 * Settings › Sub-positions › "Add all" ask where they go - to a chosen
 * sub-position, or they stay on "Without sub-position" knowingly. Nothing
 * moves without that choice; saving and moving are one undo step. The pure
 * logic is `withBareHoursMoved` in @shared/projects.
 */
import {
  projectsWithoutSubPositions,
  subPositionsFromTemplates,
  withBareHoursMoved
} from '@shared/projects'
import { UserError } from '../errors'
import { batch, commit } from '../history'
import { getData } from '../store'
import { updateProject, type ProjectPatch } from './projectActions'

/**
 * Saves a project (`updateProject`) and, when `moveTo` is the id of one of
 * its sub-positions after saving, moves the hours on the project itself
 * there. One undo step; true when anything changed.
 */
export function updateProjectMovingBareHours(
  id: string,
  patch: ProjectPatch,
  moveTo: string | null
): boolean {
  return batch('editProject', () => {
    const saved = updateProject(id, patch)
    if (moveTo === null) return saved
    const project = getData().projects.projects.find((p) => p.id === id)
    if (!project?.subPositions?.some((s) => s.id === moveTo))
      throw new UserError('errors.subPositionMissing')
    const moved = commit('editProject', (data) => withBareHoursMoved(data, id, moveTo))
    return saved || moved
  })
}

/**
 * Gives every project of the kind that has no sub-positions yet a copy of
 * the kind's defaults; with `moveToEnding`, the hours on each such project
 * itself go to its new sub-position with that ending. One undo step.
 * Returns how many projects got the sub-positions.
 */
export function giveDefaultSubPositions(
  kindId: string,
  moveToEnding: string | null = null
): number {
  const data = getData()
  const settings = data.settings.subPositions
  const kind = settings.kinds.find((k) => k.id === kindId)
  if (!kind || kind.defaults.length === 0) return 0
  const ids = new Set(
    projectsWithoutSubPositions(data.projects.projects, settings, kindId).map((p) => p.id)
  )
  if (ids.size === 0) return 0
  commit('giveSubPositions', (d) => {
    const projects = d.projects.projects.map((p) =>
      ids.has(p.id) ? { ...p, subPositions: subPositionsFromTemplates(kind.defaults) } : p
    )
    let next = { ...d, projects: { ...d.projects, projects } }
    if (moveToEnding === null) return next
    for (const p of projects) {
      const sub = ids.has(p.id) ? p.subPositions?.find((s) => s.ending === moveToEnding) : undefined
      if (sub) next = withBareHoursMoved(next, p.id, sub.id)
    }
    return next
  })
  return ids.size
}
