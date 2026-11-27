import {
  applyProjectListPlan,
  planProjectListImport,
  type ListKind,
  type ParsedProjectList
} from '@shared/importers'
import { newId } from '@shared/util'
import { commit } from '../history'
import { getData } from '../store'

/**
 * Takes over the read project lists as ONE undo step: the new projects are
 * created archived in the given categories (those of a list in Settings >
 * Sub-positions with its entries when answered "Yes"); projects the user already has stay as they are. Planned on
 * the current data, exactly like the preview shows it. Returns the ids of the
 * new projects. Doc: docs/features/project-list-import.md.
 */
export function importProjectLists(
  lists: readonly ParsedProjectList[],
  categoryByKind: Record<ListKind, string>,
  subPositionAnswers: Readonly<Record<string, boolean>>,
  otherNamesNote: (names: string[]) => string
): string[] {
  const plan = planProjectListImport(lists, getData().projects.projects)
  let ids: string[] = []
  commit('importProjectList', (data) => {
    const after = applyProjectListPlan(data, plan, {
      categoryByKind,
      otherNamesNote,
      subPositionAnswers,
      newId: () => newId('prj'),
      createdAt: new Date().toISOString()
    })
    ids = after.projects.projects.slice(data.projects.projects.length).map((p) => p.id)
    return after
  })
  return ids
}
