/**
 * What the project list buttons do: choose or drop files (several at once), add
 * more files to the preview, read
 * pasted text instead, take the new projects and the names of projects
 * without one over (one undo step, confirmed by a toast with "Undo"), cancel. Doc: docs/features/project-list-import.md.
 */
import { parseProjectList, type ListKind, type ParsedProjectList } from '@shared/importers'
import type { PickedTextFile } from '@shared/ipc'
import {
  errorMessage,
  importProjectLists,
  openDroppedTextFiles,
  pickTextFiles,
  undo
} from '@renderer/data'
import { useT } from '@renderer/i18n'
import { toast } from '@renderer/ui'
import {
  addProjectLists,
  mergeProjectLists,
  setProjectList,
  setProjectListDone,
  useProjectListUi
} from './state/projectListUi'

export interface ProjectListCommands {
  /** The file dialog, or dropped files (drag and drop) instead. */
  pickFiles: (dropped?: File[]) => Promise<void>
  /** More files into the preview (the dialog); the read ones and the categories stay. */
  addFiles: () => Promise<void>
  readText: (text: string) => void
  apply: (
    lists: ParsedProjectList[],
    categoryByKind: Record<ListKind, string>,
    subPositionAnswers: Record<string, boolean>
  ) => void
  cancel: () => void
}

export function useProjectListCommands(): ProjectListCommands {
  const t = useT()

  return {
    pickFiles: async (dropped) => {
      const before = useProjectListUi.getState().list
      setProjectList({ status: 'reading' })
      try {
        const files = dropped ? await openDroppedTextFiles(dropped) : await pickTextFiles()
        if (!files) {
          setProjectList(before.status === 'reading' ? { status: 'idle' } : before)
          return
        }
        const lists = mergeProjectLists([], files.map(readList))
        setProjectList({ status: 'ready', lists, categories: {}, subPositions: {} })
        setProjectListDone(null)
      } catch (err) {
        setProjectList({
          status: 'error',
          message: t('projectList.readFailed', { error: errorMessage(err) })
        })
      }
    },

    addFiles: async () => {
      try {
        const files = await pickTextFiles()
        if (files) addProjectLists(files.map(readList))
      } catch (err) {
        toast.error(t('projectList.readFailed', { error: errorMessage(err) }))
      }
    },

    readText: (text) => {
      setProjectList({
        status: 'ready',
        lists: [parseProjectList(text, '')],
        categories: {},
        subPositions: {}
      })
      setProjectListDone(null)
    },

    apply: (lists, categoryByKind, subPositionAnswers) => {
      let result: { created: string[]; named: string[] }
      try {
        result = importProjectLists(lists, categoryByKind, subPositionAnswers, (names) =>
          t('projectList.otherNamesNote', { names: names.join('; ') })
        )
      } catch (err) {
        toast.error(errorMessage(err))
        return
      }
      const { created, named } = result
      if (created.length === 0 && named.length === 0) {
        toast.info(t('projectList.applyNone'))
        return
      }
      setProjectList({ status: 'idle' })
      setProjectListDone({ ids: created, named })
      const parts: string[] = []
      if (created.length > 0)
        parts.push(
          created.length === 1
            ? t('projectList.appliedOne')
            : t('projectList.applied', { count: created.length })
        )
      if (named.length > 0)
        parts.push(
          named.length === 1
            ? t('projectList.namedAppliedOne')
            : t('projectList.namedApplied', { count: named.length })
        )
      // The note hides by itself after undo (the projects are gone / unnamed again).
      toast.success(parts.join(' · '), {
        action: { label: t('importer.undo'), onClick: () => void undo() }
      })
    },

    cancel: () => setProjectList({ status: 'idle' })
  }
}

/** A picked or dropped list, read with where it came from. */
function readList(f: PickedTextFile): ParsedProjectList {
  const list = parseProjectList(f.text, f.fileName)
  return f.path ? { ...list, path: f.path } : list
}
