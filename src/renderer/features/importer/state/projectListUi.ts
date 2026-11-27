/**
 * UI state of the project list import (not saved): the read lists, the
 * categories picked for new projects, and what was taken over last. Kept
 * while switching screens during a session.
 */
import { create } from 'zustand'
import { mergeReadFiles, originOf, type ListKind, type ParsedProjectList } from '@shared/importers'

export type ProjectListState =
  | { status: 'idle' }
  | { status: 'reading' }
  | { status: 'error'; message: string }
  | {
      status: 'ready'
      lists: ParsedProjectList[]
      /** Categories the user picked; a kind without one uses the suggestion. */
      categories: Partial<Record<ListKind, string>>
      /**
       * Yes / No per list of Settings > Sub-positions (kind id): do its new
       * projects get the list's sub-positions? Nothing preselected.
       */
      subPositions: Record<string, boolean>
    }

/**
 * The projects taken over last and the ones that got their name (for the
 * note; hidden once undo took them back).
 */
export interface ProjectListDone {
  ids: string[]
  named: string[]
}

interface ProjectListUiState {
  list: ProjectListState
  done: ProjectListDone | null
}

export const useProjectListUi = create<ProjectListUiState>()(() => ({
  list: { status: 'idle' },
  done: null
}))

export function setProjectList(list: ProjectListState): void {
  useProjectListUi.setState({ list })
}

export function setProjectListCategory(kind: ListKind, categoryId: string): void {
  const { list } = useProjectListUi.getState()
  if (list.status !== 'ready') return
  setProjectList({ ...list, categories: { ...list.categories, [kind]: categoryId } })
}

export function setProjectListSubPositions(kindId: string, yes: boolean): void {
  const { list } = useProjectListUi.getState()
  if (list.status !== 'ready') return
  setProjectList({ ...list, subPositions: { ...list.subPositions, [kindId]: yes } })
}

/**
 * `added` after `before` (`mergeReadFiles`): a list from the same place is
 * read again in its place; one of the same name from another folder is kept
 * and both are named with their folder (in its lines too).
 */
export function mergeProjectLists(
  before: readonly ParsedProjectList[],
  added: readonly ParsedProjectList[]
): ParsedProjectList[] {
  return mergeReadFiles(
    before,
    added,
    (l) => originOf(l.file, l.path),
    (l, file) =>
      l.file === file
        ? l
        : {
            ...l,
            file,
            projects: l.projects.map((p) => ({ ...p, file })),
            skipped: l.skipped.map((s) => ({ ...s, file }))
          }
  )
}

/** Lists added to the read ones (`mergeProjectLists`). */
export function addProjectLists(lists: ParsedProjectList[]): void {
  const { list } = useProjectListUi.getState()
  if (list.status !== 'ready') return
  setProjectList({ ...list, lists: mergeProjectLists(list.lists, lists) })
}

/** One list taken out of the preview (by its place); the last one gone: the entry again. */
export function removeProjectList(index: number): void {
  const { list } = useProjectListUi.getState()
  if (list.status !== 'ready') return
  const lists = list.lists.filter((_, i) => i !== index)
  setProjectList(lists.length === 0 ? { status: 'idle' } : { ...list, lists })
}

export function setProjectListDone(done: ProjectListDone | null): void {
  useProjectListUi.setState({ done })
}
