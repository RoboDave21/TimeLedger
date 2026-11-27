import {
  applyProjectListPlan,
  planProjectListImport,
  type ListKind,
  type ParsedProjectList
} from '@shared/importers'
import { newId } from '@shared/util'
import { commit } from '../history'
import { getData } from '../store'

/** What a project list take-over did. */
export interface ProjectListResult {
  /** Ids of the new (archived) projects. */
  created: string[]
  /** Ids of the projects without a name that got the list's name. */
  named: string[]
}

/**
 * Takes over the read project lists as ONE undo step: the new projects are
 * created archived in the given categories (those of a list in Settings >
 * Sub-positions with its entries when answered "Yes"); projects the user
 * already has without a name get the list's name; all others stay as they
 * are. Planned on the current data, exactly like the preview shows it.
 * Doc: docs/features/project-list-import.md.
 */
export function importProjectLists(
  lists: readonly ParsedProjectList[],
  categoryByKind: Record<ListKind, string>,
  subPositionAnswers: Readonly<Record<string, boolean>>,
  otherNamesNote: (names: string[]) => string
): ProjectListResult {
  const plan = planProjectListImport(lists, getData().projects.projects)
  const result: ProjectListResult = { created: [], named: [] }
  commit('importProjectList', (data) => {
    const after = applyProjectListPlan(data, plan, {
      categoryByKind,
      otherNamesNote,
      subPositionAnswers,
      newId: () => newId('prj'),
      createdAt: new Date().toISOString()
    })
    const before = new Map(data.projects.projects.map((p) => [p.id, p]))
    for (const p of after.projects.projects) {
      const old = before.get(p.id)
      if (!old) result.created.push(p.id)
      else if (old.name !== p.name) result.named.push(p.id)
    }
    return after
  })
  return result
}
